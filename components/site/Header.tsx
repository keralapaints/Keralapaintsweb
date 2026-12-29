import { siteNavigation } from "@/data/navigation";
import { toPublic } from "@/lib/addresses";
import { buildProductMenu } from "@/lib/product/product-menu";
import { getProductPages } from "@/lib/server/products-repo";
import { getSeoStore } from "@/lib/server/seo-store";
import { HeaderNav, type HeaderProps } from "./HeaderNav";

/**
 * The site header. It reads the published products (MongoDB, or data/ without one) on the server, so the Products
 * menu lists every category with its products, including products added in /admin; the menu itself is HeaderNav.
 */
export async function Header(props: HeaderProps) {
  const [pages, { addresses }] = await Promise.all([getProductPages(), getSeoStore()]);
  const productMenu = buildProductMenu(pages).map((category) => ({ ...category, href: toPublic(category.href, addresses) }));
  // Links follow pages whose address was changed in /admin/seo.
  const navigation = siteNavigation.map((item) => ({
    ...item,
    ...(item.href ? { href: toPublic(item.href, addresses) } : {}),
    ...(item.items ? { items: item.items.map((entry) => ({ ...entry, href: toPublic(entry.href, addresses) })) } : {}),
  }));
  return <HeaderNav {...props} productMenu={productMenu} navigation={navigation} />;
}
