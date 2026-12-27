import "@/styles/components/header/header.css";
import HeaderContainer from "@/components/header/HeaderContainer";
import { isDemoMode } from "@/demo/config";
import { DEMO_CHAINS } from "@/demo/data/chains";
import { serverApiBaseUrl } from "@/utils/api-base";

async function fetchChainsData() {
  if (isDemoMode) return DEMO_CHAINS;

  const response = await fetch(`${serverApiBaseUrl()}/assets/chains-list`, {
    next: { revalidate: 86000 },
  });

  if (!response.ok) {
    throw new Error("Failed to fetch the assets data.");
  }

  return response.json();
}

const Header = async () => {
  return (
    <header className="header-root dark:header-root py-4 px-4 lg:px-12">
      <HeaderContainer chains={await fetchChainsData()} />
    </header>
  );
};

export default Header;
