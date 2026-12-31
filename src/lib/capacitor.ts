import { Capacitor } from '@capacitor/core';
import { App } from '@capacitor/app';
import { StatusBar, Style } from '@capacitor/status-bar';
import { SplashScreen } from '@capacitor/splash-screen';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';

export const isNativeApp = Capacitor.isNativePlatform();

export async function initNativeShell(onDeepLink: (path: string) => void) {
  if (!isNativeApp) return;

  try {
    await StatusBar.setStyle({ style: Style.Dark });
    await StatusBar.setBackgroundColor({ color: '#3B0A14' });
  } catch {
    // ignore on unsupported WebViews
  }

  try {
    await SplashScreen.hide();
  } catch {
    // ignore
  }

  try {
    App.addListener('appUrlOpen', ({ url }) => {
      try {
        const parsed = new URL(url);
        // Handle saubhagya://product/slug and https://saubhagyaemporium.in/product/slug
        const routePath =
          parsed.protocol === 'kaveri:'
            ? `/${parsed.host}${parsed.pathname}${parsed.search}`
            : `${parsed.pathname}${parsed.search}`;
        if (routePath && routePath !== '/') onDeepLink(routePath);
      } catch {
        // ignore malformed deep link
      }
    });
  } catch {
    // ignore
  }
}

export async function capturePhotoOrReceipt(): Promise<string | null> {
  if (isNativeApp) {
    try {
      const photo = await Camera.getPhoto({
        quality: 80,
        allowEditing: false,
        resultType: CameraResultType.DataUrl,
        source: CameraSource.Prompt,
      });
      return photo.dataUrl || null;
    } catch {
      return null;
    }
  }
  return null;
}
