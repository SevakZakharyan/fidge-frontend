import "@/styles/pages/home-s3.css";
import HomePriceChangesEmblaCarousel from "@/components/carousels/embla/HomePriceChangesEmblaCarousel";
import TranslatedText from "@/components/TranslatedText";
import { isDemoMode } from "@/demo/config";
import { DEMO_TOP_ASSETS } from "@/demo/data/top-assets";
import type { TopAsset } from "@/types/top-asset";
import { serverApiBaseUrl } from "@/utils/api-base";

// The price cards are decorative: if the API fails, the section is hidden rather than failing the whole
// landing page (a throw here renders the root error boundary).
async function fetchAssetsData(): Promise<TopAsset[]> {
  if (isDemoMode) return DEMO_TOP_ASSETS;

  try {
    const response = await fetch(`${serverApiBaseUrl()}/assets/top-volatile`, {
      next: { revalidate: 300 },
    });

    if (!response.ok) {
      console.error(`[HomeSection3] /assets/top-volatile responded ${response.status}`);

      return [];
    }

    const assets = await response.json();

    return Array.isArray(assets) ? assets : [];
  } catch (error) {
    console.error("[HomeSection3] /assets/top-volatile request failed", error);

    return [];
  }
}

const HomeSection3 = async () => {
  const assetData = await fetchAssetsData();
  if (assetData.length === 0) {
    return null;
  }

  return (
    <div className="relative">
      <div className="lg:block hidden hs3-gradient"></div>
      <div className="lg:px-0 px-4">
        <span className="hs3-title">
          <TranslatedText messageKey="HomeSection3.title" />
        </span>
      </div>

      <div>
        <div className="h-full w-full flex relative">
          <HomePriceChangesEmblaCarousel slides={assetData} />
        </div>
      </div>
    </div>
  );
};

export default HomeSection3;
