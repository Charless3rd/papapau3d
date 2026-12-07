package com.papapau3d.game;

import android.app.Activity;
import android.os.CancellationSignal;
import androidx.annotation.NonNull;
import androidx.core.content.ContextCompat;
import androidx.credentials.ClearCredentialStateRequest;
import androidx.credentials.Credential;
import androidx.credentials.CredentialManager;
import androidx.credentials.CredentialManagerCallback;
import androidx.credentials.CustomCredential;
import androidx.credentials.GetCredentialRequest;
import androidx.credentials.GetCredentialResponse;
import androidx.credentials.exceptions.ClearCredentialException;
import androidx.credentials.exceptions.GetCredentialCancellationException;
import androidx.credentials.exceptions.GetCredentialException;
import androidx.credentials.exceptions.NoCredentialException;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.libraries.identity.googleid.GetGoogleIdOption;
import com.google.android.libraries.identity.googleid.GetSignInWithGoogleOption;
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential;
import com.google.android.libraries.identity.googleid.GoogleIdTokenParsingException;
import java.util.concurrent.Executor;

@CapacitorPlugin(name = "NativeGoogleAuth")
public class NativeGoogleAuthPlugin extends Plugin {

    @PluginMethod
    public void signIn(PluginCall call) {
        String serverClientId = call.getString("serverClientId");
        if (serverClientId == null || serverClientId.trim().isEmpty()) {
            call.reject("Missing serverClientId.", "MISSING_CLIENT_ID");
            return;
        }

        Activity activity = getActivity();
        if (activity == null) {
            call.reject("Android activity unavailable.", "NO_ACTIVITY");
            return;
        }

        String trimmedClientId = serverClientId.trim();
        CredentialManager credentialManager = CredentialManager.create(activity);
        Executor executor = ContextCompat.getMainExecutor(activity);

        GetSignInWithGoogleOption signInWithGoogleOption =
                new GetSignInWithGoogleOption.Builder(trimmedClientId).build();

        GetCredentialRequest primaryRequest = new GetCredentialRequest.Builder()
                .addCredentialOption(signInWithGoogleOption)
                .build();

        credentialManager.getCredentialAsync(
                activity,
                primaryRequest,
                new CancellationSignal(),
                executor,
                new CredentialManagerCallback<GetCredentialResponse, GetCredentialException>() {
                    @Override
                    public void onResult(GetCredentialResponse result) {
                        resolveCredential(call, result);
                    }

                    @Override
                    public void onError(@NonNull GetCredentialException primaryError) {
                        if (primaryError instanceof GetCredentialCancellationException) {
                            call.reject("Login com Google cancelado.", "CANCELLED");
                            return;
                        }

                        GetGoogleIdOption googleIdOption = new GetGoogleIdOption.Builder()
                                .setFilterByAuthorizedAccounts(false)
                                .setServerClientId(trimmedClientId)
                                .setAutoSelectEnabled(false)
                                .build();

                        GetCredentialRequest fallbackRequest = new GetCredentialRequest.Builder()
                                .addCredentialOption(googleIdOption)
                                .build();

                        credentialManager.getCredentialAsync(
                                activity,
                                fallbackRequest,
                                new CancellationSignal(),
                                executor,
                                new CredentialManagerCallback<GetCredentialResponse, GetCredentialException>() {
                                    @Override
                                    public void onResult(GetCredentialResponse fallbackResult) {
                                        resolveCredential(call, fallbackResult);
                                    }

                                    @Override
                                    public void onError(@NonNull GetCredentialException fallbackError) {
                                        if (fallbackError instanceof GetCredentialCancellationException) {
                                            call.reject("Login com Google cancelado.", "CANCELLED");
                                            return;
                                        }
                                        String code = (primaryError instanceof NoCredentialException &&
                                                fallbackError instanceof NoCredentialException)
                                                ? "NO_CREDENTIAL"
                                                : primaryError.getType();
                                        String detail = primaryError.getMessage();
                                        if (detail == null || detail.isEmpty()) {
                                            detail = fallbackError.getMessage();
                                        }
                                        call.reject(
                                                detail != null ? detail : "Falha no login nativo do Android.",
                                                code
                                        );
                                    }
                                }
                        );
                    }
                }
        );
    }

    @PluginMethod
    public void signOut(PluginCall call) {
        Activity activity = getActivity();
        if (activity == null) {
            call.resolve();
            return;
        }
        CredentialManager credentialManager = CredentialManager.create(activity);
        credentialManager.clearCredentialStateAsync(
                new ClearCredentialStateRequest(),
                new CancellationSignal(),
                ContextCompat.getMainExecutor(activity),
                new CredentialManagerCallback<Void, ClearCredentialException>() {
                    @Override
                    public void onResult(Void result) {
                        call.resolve();
                    }

                    @Override
                    public void onError(@NonNull ClearCredentialException e) {
                        call.resolve();
                    }
                }
        );
    }

    private void resolveCredential(PluginCall call, GetCredentialResponse response) {
        Credential credential = response.getCredential();
        if (credential instanceof CustomCredential &&
                GoogleIdTokenCredential.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL.equals(credential.getType())) {
            try {
                GoogleIdTokenCredential googleCred = GoogleIdTokenCredential.createFrom(credential.getData());
                JSObject ret = new JSObject();
                ret.put("idToken", googleCred.getIdToken());
                ret.put("email", googleCred.getId());
                if (googleCred.getDisplayName() != null) {
                    ret.put("displayName", googleCred.getDisplayName());
                }
                call.resolve(ret);
                return;
            } catch (GoogleIdTokenParsingException e) {
                call.reject("Resposta de credencial Google inválida.", "PARSE_ERROR", e);
                return;
            }
        }
        call.reject("Tipo de credencial inesperado.", "UNEXPECTED_CREDENTIAL");
    }
}
