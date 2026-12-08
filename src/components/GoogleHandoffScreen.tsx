import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, ExternalLink, Loader2, XCircle } from 'lucide-react';
import {
  getFirestoreUserNick,
  getGoogleRedirectResult,
  isCurrentVerifiedFirebaseUser,
  signInWithOAuthPopup,
  signInWithOAuthRedirect,
  upsertUserAccountDoc,
  type SocialOAuthProvider,
} from '../firebase';
import { getServerBase } from '../game/serverConfig';

interface GoogleHandoffScreenProps {
  handoffId: string;
  initialProvider?: SocialOAuthProvider;
}

type HandoffUiState =
  | { phase: 'checking' }
  | { phase: 'ready' }
  | { phase: 'signing_in' }
  | { phase: 'done'; mode: 'authenticated' | 'needs_profile'; detail: string }
  | { phase: 'error'; message: string };

const PROVIDER_LABELS: Record<SocialOAuthProvider, string> = {
  google: 'Google',
  github: 'GitHub',
  facebook: 'Facebook',
  twitter: 'X (Twitter)',
};

function ProviderLogo({ provider }: { provider: SocialOAuthProvider }) {
  if (provider === 'github') {
    return (
      <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0 fill-current" aria-hidden="true">
        <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56 0-.28-.01-1.02-.02-2-3.2.7-3.88-1.54-3.88-1.54-.52-1.33-1.28-1.69-1.28-1.69-1.05-.71.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.68 0-1.25.45-2.28 1.18-3.08-.12-.29-.51-1.46.11-3.04 0 0 .97-.31 3.16 1.18a10.9 10.9 0 0 1 5.76 0c2.19-1.49 3.16-1.18 3.16-1.18.62 1.58.23 2.75.11 3.04.74.8 1.18 1.83 1.18 3.08 0 4.41-2.69 5.39-5.25 5.67.41.36.78 1.06.78 2.14 0 1.55-.01 2.8-.01 3.18 0 .31.21.68.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
      </svg>
    );
  }
  if (provider === 'facebook') {
    return (
      <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0 fill-current" aria-hidden="true">
        <path d="M22.675 0H1.325C.593 0 0 .593 0 1.325v21.351C0 23.407.593 24 1.325 24H12.82v-9.294H9.692v-3.622h3.128V8.413c0-3.1 1.893-4.788 4.659-4.788 1.325 0 2.463.099 2.795.143v3.24l-1.918.001c-1.504 0-1.795.715-1.795 1.763v2.313h3.587l-.467 3.622h-3.12V24h6.116c.73 0 1.323-.593 1.323-1.325V1.325C24 .593 23.407 0 22.675 0Z" />
      </svg>
    );
  }
  if (provider === 'twitter') {
    return (
      <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0 fill-current" aria-hidden="true">
        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

export function GoogleHandoffScreen({
  handoffId,
  initialProvider = 'google',
}: GoogleHandoffScreenProps) {
  const [provider, setProvider] = useState<SocialOAuthProvider>(initialProvider);
  const [state, setState] = useState<HandoffUiState>({ phase: 'checking' });

  const providerLabel = PROVIDER_LABELS[provider];

  const completeWithToken = useCallback(
    async (uid: string, email: string | null, displayName: string | null, idToken: string) => {
      const firestoreNick = await getFirestoreUserNick(uid).catch(() => null);
      const res = await fetch(`${getServerBase()}/api/auth/google/handoff/complete`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'XMLHttpRequest',
        },
        body: JSON.stringify({
          handoffId,
          idToken,
          firestoreNick,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setState({
          phase: 'error',
          message: data.error || 'Não foi possível concluir o login.',
        });
        return;
      }

      if (data.status === 'authenticated') {
        if (
          uid &&
          email &&
          typeof data.nick === 'string' &&
          data.nick &&
          isCurrentVerifiedFirebaseUser(uid)
        ) {
          void upsertUserAccountDoc(uid, data.nick, email).catch(() => {});
        }
        setState({
          phase: 'done',
          mode: 'authenticated',
          detail: typeof data.nick === 'string' ? data.nick : '',
        });
        return;
      }

      setState({
        phase: 'done',
        mode: 'needs_profile',
        detail:
          (typeof data.email === 'string' && data.email) || email || displayName || '',
      });
    },
    [handoffId],
  );

  useEffect(() => {
    let cancelled = false;
    const init = async () => {
      try {
        const redirectResult = await getGoogleRedirectResult().catch(() => null);
        if (cancelled) return;
        if (redirectResult) {
          setState({ phase: 'signing_in' });
          await completeWithToken(
            redirectResult.user.uid,
            redirectResult.user.email,
            redirectResult.user.displayName,
            redirectResult.idToken,
          );
          return;
        }

        const res = await fetch(
          `${getServerBase()}/api/auth/google/handoff/info?handoffId=${encodeURIComponent(handoffId)}`,
          { cache: 'no-store' },
        );
        const data = await res.json().catch(() => ({}));
        if (cancelled) return;
        if (
          data.provider === 'google' ||
          data.provider === 'github' ||
          data.provider === 'facebook' ||
          data.provider === 'twitter'
        ) {
          setProvider(data.provider);
        }
        if (!res.ok || !data.valid) {
          setState({
            phase: 'error',
            message:
              data.error ||
              'Esta solicitação de login expirou. Volte para o jogo e tente entrar novamente.',
          });
          return;
        }
        if (data.status !== 'pending') {
          setState({
            phase: 'done',
            mode: data.status === 'needs_profile' ? 'needs_profile' : 'authenticated',
            detail: '',
          });
          return;
        }
        setState({ phase: 'ready' });
      } catch {
        if (!cancelled) {
          setState({
            phase: 'error',
            message: 'Erro de conexão com o servidor. Verifique sua internet e tente novamente.',
          });
        }
      }
    };
    void init();
    return () => {
      cancelled = true;
    };
  }, [handoffId, completeWithToken]);

  const handleStartOAuth = async () => {
    setState({ phase: 'signing_in' });
    try {
      const { user, idToken } = await signInWithOAuthPopup(provider);
      await completeWithToken(user.uid, user.email, user.displayName, idToken);
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/unauthorized-domain') {
        const host = typeof window !== 'undefined' ? window.location.hostname : '';
        setState({
          phase: 'error',
          message: `Domínio não autorizado no Firebase Auth (${host}). Adicione-o em Authentication → Domínios autorizados.`,
        });
        return;
      }
      if (code === 'auth/operation-not-allowed') {
        setState({
          phase: 'error',
          message: `O provedor ${providerLabel} ainda não está ativado no Firebase Console (Authentication → Sign-in method).`,
        });
        return;
      }
      if (code === 'auth/account-exists-with-different-credential') {
        setState({
          phase: 'error',
          message:
            'Já existe uma conta cadastrada com este e-mail usando outro método de login. Entre por ele.',
        });
        return;
      }
      if (code === 'auth/popup-blocked') {
        try {
          await signInWithOAuthRedirect(provider);
          return;
        } catch {
          setState({
            phase: 'error',
            message: `O navegador bloqueou o pop-up (${providerLabel}). Permita pop-ups e tente de novo.`,
          });
          return;
        }
      }
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setState({ phase: 'ready' });
        return;
      }
      setState({
        phase: 'error',
        message: code
          ? `Não foi possível conectar com sua conta ${providerLabel} (${code}).`
          : `Não foi possível conectar com sua conta ${providerLabel}. Tente novamente.`,
      });
    }
  };

  const buttonClass =
    provider === 'facebook'
      ? 'w-full bg-[#1877F2] hover:bg-[#166fe5] text-white font-semibold text-sm py-3 px-4 rounded-xl shadow transition active:scale-[0.99] cursor-pointer flex items-center justify-center gap-2.5'
      : provider === 'github'
        ? 'w-full bg-zinc-800 hover:bg-zinc-700 border border-white/15 text-white font-semibold text-sm py-3 px-4 rounded-xl shadow transition active:scale-[0.99] cursor-pointer flex items-center justify-center gap-2.5'
        : provider === 'twitter'
          ? 'w-full bg-black hover:bg-zinc-900 border border-white/20 text-white font-semibold text-sm py-3 px-4 rounded-xl shadow transition active:scale-[0.99] cursor-pointer flex items-center justify-center gap-2.5'
          : 'w-full bg-white hover:bg-zinc-100 text-zinc-900 font-semibold text-sm py-3 px-4 rounded-xl shadow transition active:scale-[0.99] cursor-pointer flex items-center justify-center gap-2.5';

  return (
    <div className="min-h-[100dvh] w-full bg-zinc-950 text-zinc-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-zinc-900/95 border border-amber-400/30 rounded-2xl p-6 shadow-2xl text-center space-y-4">
        <div className="space-y-1">
          <div className="font-game text-2xl sm:text-3xl text-amber-300 tracking-wide">
            PAPA-PAU 3D
          </div>
          <p className="text-xs text-zinc-400">
            Autenticação segura com {providerLabel} para o aplicativo
          </p>
        </div>

        {state.phase === 'checking' && (
          <div className="py-6 flex flex-col items-center gap-3 text-sm text-zinc-300">
            <Loader2 className="w-7 h-7 animate-spin text-amber-400" />
            <span>Verificando solicitação de login...</span>
          </div>
        )}

        {state.phase === 'ready' && (
          <div className="space-y-4">
            <p className="text-sm text-zinc-200 leading-relaxed">
              Toque no botão abaixo para escolher sua conta {providerLabel} neste navegador e
              liberar seu acesso automaticamente no jogo.
            </p>
            <button type="button" onClick={handleStartOAuth} className={buttonClass}>
              <ProviderLogo provider={provider} />
              <span>Continuar com {providerLabel}</span>
            </button>
          </div>
        )}

        {state.phase === 'signing_in' && (
          <div className="py-6 flex flex-col items-center gap-3 text-sm text-zinc-300">
            <Loader2 className="w-7 h-7 animate-spin text-amber-400" />
            <span>Conectando sua conta {providerLabel}...</span>
          </div>
        )}

        {state.phase === 'done' && (
          <div className="space-y-3 py-2">
            <div className="flex justify-center">
              <CheckCircle2 className="w-12 h-12 text-emerald-400" />
            </div>
            <div className="font-game text-lg text-emerald-300">
              {state.mode === 'authenticated'
                ? 'Login concluído!'
                : `Conta ${providerLabel} verificada!`}
            </div>
            <p className="text-sm text-zinc-200 leading-relaxed">
              {state.mode === 'authenticated'
                ? state.detail
                  ? `Você entrou como ${state.detail}. Agora volte para o aplicativo Papa-Pau 3D — ele já vai entrar automaticamente.`
                  : 'Agora volte para o aplicativo Papa-Pau 3D — ele já vai entrar automaticamente.'
                : state.detail
                  ? `Conta ${state.detail} conectada! Volte para o Papa-Pau 3D para escolher seu Nick e Senha.`
                  : 'Volte para o Papa-Pau 3D para concluir seu Nick e Senha.'}
            </p>
            <button
              type="button"
              onClick={() => window.close()}
              className="inline-flex items-center justify-center gap-1.5 bg-zinc-800 hover:bg-zinc-700 border border-white/15 rounded-xl px-4 py-2 text-xs font-semibold text-zinc-200 cursor-pointer"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Fechar esta aba</span>
            </button>
          </div>
        )}

        {state.phase === 'error' && (
          <div className="space-y-3 py-2">
            <div className="flex justify-center">
              <XCircle className="w-11 h-11 text-red-400" />
            </div>
            <p className="text-sm text-red-300 font-medium leading-relaxed">{state.message}</p>
            <button
              type="button"
              onClick={() => setState({ phase: 'ready' })}
              className="bg-zinc-800 hover:bg-zinc-700 border border-white/15 rounded-xl px-4 py-2 text-xs font-semibold text-zinc-200 cursor-pointer"
            >
              Tentar novamente
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
