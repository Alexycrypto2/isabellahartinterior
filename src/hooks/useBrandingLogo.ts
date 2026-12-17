import { useEffect } from 'react';
import { useSiteSetting } from '@/hooks/useSiteSettings';
import defaultLogo from '@/assets/logo-isabelle-hart.png';

/**
 * Returns the brand logo URL.
 * Priority: admin-uploaded logo from site_settings.branding.logoUrl → bundled default.
 */
export const useBrandingLogo = () => {
  const { data } = useSiteSetting('branding');
  const customUrl = (data?.value as { logoUrl?: string } | undefined)?.logoUrl;
  return customUrl && customUrl.trim().length > 0 ? customUrl : defaultLogo;
};

/**
 * Applies the admin-uploaded favicon (site_settings.branding.faviconUrl)
 * to the page's icon links when one is set. When it is empty, the
 * bundled default icons from index.html stay in place.
 */
export const useBrandingFavicon = () => {
  const { data } = useSiteSetting('branding');
  const faviconUrl = (data?.value as { faviconUrl?: string } | undefined)?.faviconUrl;

  useEffect(() => {
    if (!faviconUrl || faviconUrl.trim().length === 0) return;
    const links = document.querySelectorAll<HTMLLinkElement>(
      'link[rel="icon"], link[rel="shortcut icon"], link[rel="apple-touch-icon"]'
    );
    links.forEach((link) => {
      link.href = faviconUrl;
    });
  }, [faviconUrl]);
};

export { defaultLogo };
