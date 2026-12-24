import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Хук для инициализации Telegram Web App SDK
 * Настраивает Back Button, Main Button, тему, вибрацию
 * Использует глобальный (window as any).Telegram.WebApp API (совместимо с любой версией SDK)
 */
export function useTelegram() {
  const [isReady, setIsReady] = useState(false);
  const [theme, setTheme] = useState<'light' | 'dark'>('dark');
  const backHandlerRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    let mounted = true;

    function init() {
      try {
        // Проверяем доступность Telegram Web App API
        const webApp = (window as any).Telegram?.WebApp;
        if (!webApp) {
          console.warn('Telegram WebApp not available, running in standalone mode');
          if (mounted) setIsReady(true);
          return;
        }

        // Инициализация (ready) — сообщаем Telegram, что Mini App загружен
        webApp.ready();

        // Расширяем на весь экран
        webApp.expand?.();

        // Подписываемся на изменение темы
        const onThemeChange = () => {
          if (!mounted) return;
          const bg = webApp.themeParams?.bg_color || '#1a1a2e';
          const isDark = parseInt(bg.slice(1, 3), 16) < 128;
          setTheme(isDark ? 'dark' : 'light');
          // Принудительно обновляем CSS переменные
          document.documentElement.style.setProperty('--tg-theme-bg-color', webApp.themeParams?.bg_color || '#1a1a2e');
          document.documentElement.style.setProperty('--tg-theme-text-color', webApp.themeParams?.text_color || '#eaeaea');
          document.documentElement.style.setProperty('--tg-theme-hint-color', webApp.themeParams?.hint_color || '#888');
          document.documentElement.style.setProperty('--tg-theme-link-color', webApp.themeParams?.link_color || '#00aaff');
          document.documentElement.style.setProperty('--tg-theme-button-color', webApp.themeParams?.button_color || '#00aaff');
          document.documentElement.style.setProperty('--tg-theme-button-text-color', webApp.themeParams?.button_text_color || '#fff');
          document.documentElement.style.setProperty('--tg-theme-secondary-bg-color', webApp.themeParams?.secondary_bg_color || '#16213e');
        };

        webApp.onEvent?.('themeChanged', onThemeChange);

        // Начальная тема
        onThemeChange();

        // Настраиваем Main Button
        if (webApp.MainButton) {
          webApp.MainButton.setParams({
            text: 'Рассчитать',
            color: webApp.themeParams?.button_color || '#00aaff',
            textColor: webApp.themeParams?.button_text_color || '#fff',
            isVisible: false,
            isActive: true,
          });
        }

        // Back Button скрыт по умолчанию (одностраничное приложение)
        webApp.BackButton?.hide?.();

        if (mounted) setIsReady(true);
      } catch (e) {
        console.warn('Telegram SDK error, running in standalone mode:', e);
        if (mounted) setIsReady(true);
      }
    }

    init();

    return () => {
      mounted = false;
      const webApp = (window as any).Telegram?.WebApp;
      webApp?.offEvent?.('themeChanged', () => {});
    };
  }, []);

  // Вспомогательные функции
  const hapticImpact = (style: 'light' | 'medium' | 'heavy' = 'medium') => {
    try {
      (window as any).Telegram?.WebApp?.HapticFeedback?.impactOccurred?.(style);
    } catch {}
  };

  const hapticNotification = (type: 'success' | 'error' | 'warning') => {
    try {
      (window as any).Telegram?.WebApp?.HapticFeedback?.notificationOccurred?.(type);
    } catch {}
  };

  const showMainButton = (onClick: () => void) => {
    try {
      const mb = (window as any).Telegram?.WebApp?.MainButton;
      if (mb) {
        mb.setParams({ isVisible: true, isActive: true });
        mb.onClick(onClick);
        mb.show();
      }
    } catch {}
  };

  const hideMainButton = () => {
    try {
      (window as any).Telegram?.WebApp?.MainButton?.hide?.();
    } catch {}
  };

  // Нативная кнопка «Назад» Telegram (используется на экране «Подробнее»)
  const showBackButton = useCallback((onClick: () => void) => {
    try {
      const bb = (window as any).Telegram?.WebApp?.BackButton;
      if (!bb) return;
      if (backHandlerRef.current) bb.offClick?.(backHandlerRef.current);
      backHandlerRef.current = onClick;
      bb.onClick?.(onClick);
      bb.show?.();
    } catch {}
  }, []);

  const hideBackButton = useCallback(() => {
    try {
      const bb = (window as any).Telegram?.WebApp?.BackButton;
      if (!bb) return;
      if (backHandlerRef.current) {
        bb.offClick?.(backHandlerRef.current);
        backHandlerRef.current = null;
      }
      bb.hide?.();
    } catch {}
  }, []);

  const setMainButton = (params: { text?: string; isVisible?: boolean; isActive?: boolean; onClick?: () => void }) => {
    try {
      const mb = (window as any).Telegram?.WebApp?.MainButton;
      if (mb) {
        if (params.text) mb.setParams({ text: params.text });
        if (params.isVisible !== undefined) mb.setParams({ isVisible: params.isVisible });
        if (params.isActive !== undefined) mb.setParams({ isActive: params.isActive });
        if (params.onClick) mb.onClick(params.onClick);
      }
    } catch {}
  };

  const expand = () => {
    try {
      (window as any).Telegram?.WebApp?.expand?.();
    } catch {}
  };

  const close = () => {
    try {
      (window as any).Telegram?.WebApp?.close?.();
    } catch {}
  };

  return {
    isReady,
    theme,
    hapticImpact,
    hapticNotification,
    showMainButton,
    hideMainButton,
    setMainButton,
    showBackButton,
    hideBackButton,
    expand,
    close,
  };
}
