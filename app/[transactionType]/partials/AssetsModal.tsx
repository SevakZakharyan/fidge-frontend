"use client";

import "@/styles/components/modals/crypto-assets-modal.css";
import { AnimatePresence } from "framer-motion";
import { useTranslations } from "next-intl";
import { useCallback, useState } from "react";

import TokenModalGuide from "@/components/guide/TokenModalGuide";
import CloseIcon from "@/components/icons/CloseIcon";
import AssetsList from "@/components/modals/crypto-assets-modal/AssetsList";
import AssetsModalChainSwitcher from "@/components/modals/crypto-assets-modal/AssetsModalChainSwitcher";
import CryptoAssetsModalDesktop from "@/components/modals/crypto-assets-modal/CryptoAssetsModalDesktop";
import FavoritesSection from "@/components/modals/crypto-assets-modal/FavoritesSection";
import SearchSection from "@/components/modals/crypto-assets-modal/SearchSection";
import SelectedAssetSection, {
  type SelectedAsset,
} from "@/components/modals/crypto-assets-modal/SelectedAssetSection";
import MobilePopupContainer from "@/components/popups/MobilePopupContainer";
import useAssetsModal from "@/hooks/useAssetsModal";
import useScreenWidth from "@/hooks/useScreenWidth";
import { MOBILE_MAX_WIDTH } from "@/shared/constants/layout";
import useWalletAssetsSync from "@/hooks/useWalletAssetsSync";
import { useAppSelector } from "@/redux/hooks";
import type Asset from "@/types/asset";
import { assetDedupeKey } from "@/utils/modal-wallet-asset-list";

interface AssetsModalProps {
  closeModalEvent: () => void;
  selectAsset: (asset: Asset) => void;
  selectedAsset?: SelectedAsset | null;
  onClearSelection?: () => void;
  /** Tokens of this chain are listed first. */
  preferredChainId?: number | null;
  /** Returns why a token cannot be selected, or `null` when it can. */
  isAssetDisabled?: (asset: Asset) => string | null;
  /** Disabled networks stay visible in the filter, greyed out. */
  isChainDisabled?: (chainId?: number | null) => boolean;
  /** Network filter to start with. Defaults to the network selected in the header. */
  initialChainLocalId?: string;
}

/** The token picker. Its network filter is its own, so it never changes the header's network. */
const AssetsModal = ({
  closeModalEvent,
  selectAsset,
  selectedAsset = null,
  onClearSelection,
  preferredChainId,
  isAssetDisabled,
  isChainDisabled,
  initialChainLocalId,
}: AssetsModalProps) => {
  const t = useTranslations();
  const isMobile = useScreenWidth() <= MOBILE_MAX_WIDTH;
  const headerChainLocalId = useAppSelector((state) => state.tradeChain.chainLocalId);
  const [chainLocalId, setChainLocalId] = useState(initialChainLocalId ?? headerChainLocalId);
  /** On a phone the lists wait for the opening animation, which keeps it smooth. */
  const [isSheetOpened, setIsSheetOpened] = useState(false);

  useWalletAssetsSync({ enabled: true });
  const {
    modalAssets,
    favoriteAssets,
    searchValue,
    isLoading,
    hasMore,
    toggleFavorite,
    searchAssets,
    loadMoreAssets,
  } = useAssetsModal(chainLocalId, preferredChainId);

  /** A stored favorite can be outdated, so the row from the loaded list wins. */
  const selectListedAsset = useCallback(
    (asset: Asset) => {
      const key = assetDedupeKey(asset.platform, asset.contractAddress);
      const listedAsset = modalAssets.find(
        ({ platform, contractAddress }) => assetDedupeKey(platform, contractAddress) === key
      );

      selectAsset(listedAsset ?? asset);
    },
    [modalAssets, selectAsset]
  );

  const lists = (
    <>
      <FavoritesSection
        favoriteAssets={favoriteAssets}
        onSelect={selectListedAsset}
        onRemove={toggleFavorite}
        chainLocalId={chainLocalId}
        getDisabledReason={isAssetDisabled}
      />

      <div className="cm-assets-list">
        <div className="h-0.5 dark:bg-[#292c44] bg-[#E7E0F8] rounded-sm" />

        <AssetsList
          assets={modalAssets}
          isLoading={isLoading}
          hasMore={hasMore}
          onLoadMore={loadMoreAssets}
          onSelect={selectListedAsset}
          onToggleFavorite={toggleFavorite}
          selectedAsset={selectedAsset}
          chainLocalId={chainLocalId}
          searchValue={searchValue}
          getDisabledReason={isAssetDisabled}
        />
      </div>
    </>
  );

  const content = (
    <div
      className={`cm-mobile-content w-full p-0 lg:p-8 flex flex-col relative overflow-hidden h-full flex-1${isMobile ? " min-h-0" : ""}`}
    >
      <TokenModalGuide />

      <div className={isMobile ? "shrink-0" : undefined}>
        <div className="cm-title-s">
          <div>
            <span className="cm-title">{t("select.aToken")}</span>
          </div>

          <div className="hidden lg:block">
            <button
              onClick={closeModalEvent}
              aria-label="Close modal"
              className="text-[#858799] hover:text-[#5C2FD3] dark:text-[#ECF1F0] dark:hover:text-white transition-colors"
            >
              <CloseIcon />
            </button>
          </div>
        </div>

        <div className="w-full px-0 pt-2 lg:px-0">
          <AssetsModalChainSwitcher
            selectedChainLocalId={chainLocalId}
            onSelectChain={setChainLocalId}
            isChainDisabled={isChainDisabled}
          />
        </div>

        <SearchSection searchAssets={searchAssets} autoFocusDesktop={!isMobile} />
      </div>

      {selectedAsset && <SelectedAssetSection asset={selectedAsset} onClear={onClearSelection} />}

      {isMobile ? (
        <div className="flex flex-col flex-1 min-h-0 overflow-hidden">{isSheetOpened && lists}</div>
      ) : (
        lists
      )}
    </div>
  );

  if (!isMobile) {
    return (
      <CryptoAssetsModalDesktop closeModalEvent={closeModalEvent}>
        {content}
      </CryptoAssetsModalDesktop>
    );
  }

  return (
    <AnimatePresence>
      <MobilePopupContainer
        onClose={closeModalEvent}
        onEntranceAnimationComplete={() => setIsSheetOpened(true)}
      >
        {content}
      </MobilePopupContainer>
    </AnimatePresence>
  );
};

export default AssetsModal;
