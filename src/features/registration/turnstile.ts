"use client";

type Turnstile = {
  render: (
    container: HTMLElement,
    options: {
      sitekey: string;
      execution: "execute";
      appearance: "interaction-only";
      action: string;
      callback: (token: string) => void;
      "error-callback": () => void;
      "expired-callback": () => void;
      "timeout-callback": () => void;
    },
  ) => string;
  execute: (id: string) => void;
  remove: (id: string) => void;
};

let loading: Promise<Turnstile> | undefined;

export function loadTurnstile() {
  if (!loading) {
    loading = new Promise<Turnstile>((resolve, reject) => {
      const script = document.createElement("script");
      const nonce =
        document.querySelector<HTMLScriptElement>("script[nonce]")?.nonce;
      if (nonce) script.nonce = nonce;
      const fail = () => {
        window.clearTimeout(timeout);
        script.remove();
        reject(new Error("Turnstile unavailable"));
      };
      const timeout = window.setTimeout(fail, 15000);
      script.src =
        "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
      script.async = true;
      script.onload = () => {
        const api = (window as Window & { turnstile?: Turnstile }).turnstile;
        if (!api) return fail();
        window.clearTimeout(timeout);
        resolve(api);
      };
      script.onerror = fail;
      document.head.append(script);
    }).catch((error: unknown) => {
      loading = undefined;
      throw error;
    });
  }
  return loading;
}

export async function verifyBrowser(container: HTMLElement, sitekey: string) {
  const api = await loadTurnstile();
  return new Promise<string>((resolve, reject) => {
    let id: string | undefined;
    const finish = (token?: string) => {
      window.clearTimeout(timeout);
      if (id) api.remove(id);
      if (token) resolve(token);
      else reject(new Error("Turnstile did not verify"));
    };
    const timeout = window.setTimeout(() => finish(), 100000);
    try {
      id = api.render(container, {
        sitekey,
        execution: "execute",
        appearance: "interaction-only",
        action: "lead_registration",
        callback: finish,
        "error-callback": () => finish(),
        "expired-callback": () => finish(),
        "timeout-callback": () => finish(),
      });
      api.execute(id);
    } catch {
      finish();
    }
  });
}
