import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, ExternalLink, Loader2, XCircle } from 'lucide-react';
import {
  getFirestoreUserNick,
  getGoogleRedirectResult,
  signInWithGooglePopup,
  signInWithGoogleRedirect,
  upsertUserAccountDoc,
} from '../firebase';
import { getServerBase } from '../game/serverConfig';

interface GoogleHandoffScreenProps {
  handoffId: string;
}

type HandoffUiState =
  | { phase: 'checking' }
  | { phase: 'ready' }
  | { phase: 'signing_in' }
  | { phase: 'done'; mode: 'authenticated' | 'needs_profile'; detail: string }
  | { phase: 'error'; message: string };

export function GoogleHandoffScreen({ handoffId }: GoogleHandoffScreenProps) {
  const [state, setState] = useState<HandoffUiState>({ phase: 'checking' });

  const completeWithToken = useCallback(
    async (uid: string, email: string | null, idToken: string) => {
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
          message: data.error || 'Não foi possível concluir o login com o Google.',
        });
        return;
      }

      if (data.status === 'authenticated') {
        if (uid && email && typeof data.nick === 'string' && data.nick) {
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
        detail: typeof data.email === 'string' ? data.email : email || '',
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
        if (!res.ok || !data.valid) {
          setState({
            phase: 'error',
            message:
              data.error ||
              'Esta solicitação de login expirou. Volte para o jogo e clique em Entrar com Google novamente.',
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

  const handleStartGoogle = async () => {
    setState({ phase: 'signing_in' });
    try {
      const { user, idToken } = await signInWithGooglePopup();
      await completeWithToken(user.uid, user.email, idToken);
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
      if (code === 'auth/popup-blocked') {
        try {
          await signInWithGoogleRedirect();
          return;
        } catch {
          setState({
            phase: 'error',
            message: 'O navegador bloqueou o pop-up do Google. Permita pop-ups e tente de novo.',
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
          ? `Não foi possível conectar com sua conta Google (${code}).`
          : 'Não foi possível conectar com sua conta Google. Tente novamente.',
      });
    }
  };

  return (
    <div className="min-h-[100dvh] w-full bg-zinc-950 text-zinc-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-zinc-900/95 border border-amber-400/30 rounded-2xl p-6 shadow-2xl text-center space-y-4">
        <div className="space-y-1">
          <div className="font-game text-2xl sm:text-3xl text-amber-300 tracking-wide">
            PAPA-PAU 3D
          </div>
          <p className="text-xs text-zinc-400">
            Autenticação segura com Google para o aplicativo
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
              Toque no botão abaixo para escolher sua conta Google neste navegador e liberar seu
              acesso automaticamente no jogo.
            </p>
            <button
              type="button"
              onClick={handleStartGoogle}
              className="w-full bg-white hover:bg-zinc-100 text-zinc-900 font-semibold text-sm py-3 px-4 rounded-xl shadow transition active:scale-[0.99] cursor-pointer flex items-center justify-center gap-2.5"
            >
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
              <span>Continuar com Google</span>
            </button>
          </div>
        )}

        {state.phase === 'signing_in' && (
          <div className="py-6 flex flex-col items-center gap-3 text-sm text-zinc-300">
            <Loader2 className="w-7 h-7 animate-spin text-amber-400" />
            <span>Conectando sua conta Google...</span>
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
                : 'Conta Google verificada!'}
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
