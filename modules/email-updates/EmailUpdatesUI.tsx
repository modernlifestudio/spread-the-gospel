/**
 * Optional email updates card and Settings form. Shared module (modules/email-updates).
 * Minimal layout: one line of copy, one email field, a privacy line, Subscribe and Not now.
 */
import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Keyboard, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { EMAIL_COPY, getEmailSignupClient, isValidEmail, listenEmailSignupClient, normaliseEmail, rateLimitMessage, subscribeByEmail, type FetchLike, type SubscribeOutcome } from './emailUpdates';
import type { SignupClient } from './emailSignup';

export interface EmailPalette {
  card: string;
  text: string;
  sub: string;
  border: string;
  accent: string;
  accentText: string;
  field: string;
  error: string;
  good: string;
}

export interface EmailFormProps {
  palette: EmailPalette;
  subscribed: boolean;
  placement: 'card' | 'settings';
  fetchFn?: FetchLike;
  onOutcome: (outcome: SubscribeOutcome) => void;
  onDismiss: () => void;
  dismissLabel: string;
}

export function EmailUpdatesForm(p: EmailFormProps) {
  const k = p.palette;
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ text: string; tone: 'good' | 'error' } | null>(null);
  const [client, setClient] = useState<SignupClient | null>(getEmailSignupClient());
  const [, setRevision] = useState(0);
  const locked = useRef(false);

  useEffect(() => {
    const sync = () => setClient(getEmailSignupClient());
    const off = listenEmailSignupClient(sync);
    sync();
    return off;
  }, []);
  useEffect(() => {
    if (!client) return;
    const off = client.listen(() => setRevision((n) => n + 1));
    setRevision((n) => n + 1);
    return off;
  }, [client]);

  const saved = client?.get();
  const done = p.subscribed || !!saved?.status;

  const submit = async () => {
    if (locked.current || done) return;
    if (!isValidEmail(normaliseEmail(email))) {
      setMsg({ text: EMAIL_COPY.invalid, tone: 'error' });
      p.onOutcome({ kind: 'invalid' });
      return;
    }
    locked.current = true;
    Keyboard.dismiss();
    setBusy(true); setMsg(null);
    try {
      const outcome = await subscribeByEmail(email, p.fetchFn);
      if (outcome.kind === 'pending') setMsg({ text: EMAIL_COPY.success, tone: 'good' });
      else if (outcome.kind === 'already_subscribed') setMsg({ text: EMAIL_COPY.already, tone: 'good' });
      else if (outcome.kind === 'invalid') setMsg({ text: EMAIL_COPY.invalid, tone: 'error' });
      else if (outcome.kind === 'rate_limited') setMsg({ text: rateLimitMessage(outcome.retryAfterSeconds), tone: 'error' });
      else if (outcome.kind === 'queued') setMsg({ text: EMAIL_COPY.queued, tone: 'error' });
      else setMsg({ text: EMAIL_COPY.error, tone: 'error' });
      if (outcome.kind === 'pending' || outcome.kind === 'already_subscribed') setEmail('');
      p.onOutcome(outcome);
    } catch {
      setMsg({ text: EMAIL_COPY.error, tone: 'error' });
      p.onOutcome({ kind: 'error', reason: 'unexpected' });
    } finally {
      locked.current = false;
      setBusy(false);
    }
  };

  const button = (label: string, onPress: () => void, primary: boolean, id: string) => (
    <Pressable testID={id} accessibilityRole="button" onPress={onPress} disabled={busy} style={{ flex: 1, minHeight: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8, backgroundColor: primary ? k.accent : 'transparent', borderWidth: primary ? 0 : 1, borderColor: k.border, marginHorizontal: 4 }}>
      {busy && primary ? <ActivityIndicator color={k.accentText} /> : <Text maxFontSizeMultiplier={1.3} style={{ color: primary ? k.accentText : k.text, fontWeight: '700', fontSize: 15, textAlign: 'center' }}>{label}</Text>}
    </Pressable>
  );

  const success = saved?.status === 'pending' ? EMAIL_COPY.success
    : saved?.status === 'already_subscribed' ? EMAIL_COPY.already : EMAIL_COPY.subscribed;
  const queued = !!saved?.queue;
  const errorText = msg?.tone === 'error' ? msg.text
    : queued ? EMAIL_COPY.queued
    : saved?.notice === 'invalid' ? EMAIL_COPY.invalid
    : saved?.notice === 'retry_failed' ? EMAIL_COPY.retryFailed : null;
  const invalid = errorText === EMAIL_COPY.invalid;
  const errorView = errorText ? <Text testID="email-updates-error" accessibilityLiveRegion="polite" maxFontSizeMultiplier={1.3} style={{ color: k.error, marginTop: 6, fontSize: 13 }}>{errorText}</Text> : null;

  return (
    <View>
      <Text accessibilityRole="header" maxFontSizeMultiplier={1.3} style={{ color: k.text, fontWeight: '800', fontSize: 17 }}>{EMAIL_COPY.title}</Text>
      {done ? (
        <Text testID="email-updates-subscribed" accessibilityLiveRegion="polite" maxFontSizeMultiplier={1.3} style={{ color: k.good, marginTop: 6, fontSize: 14 }}>{success}</Text>
      ) : (
        <>
          <Text maxFontSizeMultiplier={1.3} style={{ color: k.sub, marginTop: 4, fontSize: 14 }}>{EMAIL_COPY.body}</Text>
          <TextInput
            testID="email-updates-input"
            value={email}
            onChangeText={(v) => { setEmail(v); if (msg?.tone === 'error') setMsg(null); }}
            editable={!busy}
            maxLength={254}
            placeholder={EMAIL_COPY.placeholder}
            placeholderTextColor={k.sub}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            textContentType="emailAddress"
            returnKeyType="send"
            onSubmitEditing={submit}
            accessibilityLabel="Email address"
            style={{ marginTop: 10, minHeight: 44, borderWidth: 1, borderColor: invalid ? k.error : k.border, borderRadius: 10, paddingHorizontal: 12, color: k.text, backgroundColor: k.field, fontSize: 16 }}
          />
          {invalid ? errorView : null}
          <Text testID="email-updates-privacy" maxFontSizeMultiplier={1.3} style={{ color: k.sub, marginTop: 6, fontSize: 12 }}>{EMAIL_COPY.consent}</Text>
          {!invalid ? errorView : null}
          {queued ? (
            <Pressable testID="email-updates-cancel" accessibilityRole="button" disabled={busy} onPress={() => { setMsg(null); void client?.cancel(); }} style={{ minHeight: 40, justifyContent: 'center' }}>
              <Text maxFontSizeMultiplier={1.3} style={{ color: k.sub, fontSize: 14, textDecorationLine: 'underline' }}>{EMAIL_COPY.cancel}</Text>
            </Pressable>
          ) : null}
        </>
      )}
      <View style={{ flexDirection: 'row', marginTop: 12, marginHorizontal: -4 }}>
        {done ? null : button(EMAIL_COPY.subscribe, submit, true, 'email-updates-subscribe')}
        {button(done ? EMAIL_COPY.close : p.dismissLabel, p.onDismiss, false, 'email-updates-dismiss')}
      </View>
    </View>
  );
}

/** Bottom card shown after the 3rd session. */
export function EmailUpdatesCard(p: Omit<EmailFormProps, 'placement' | 'dismissLabel'> & { bottom?: number }) {
  const k = p.palette;
  return (
    <KeyboardAvoidingView pointerEvents="box-none" behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, top: 0, justifyContent: 'flex-end' }}>
      <View pointerEvents="box-none" style={{ paddingHorizontal: 12, paddingBottom: p.bottom ?? 24 }}>
        <View testID="email-updates-card" style={{ backgroundColor: k.card, borderRadius: 16, padding: 16, borderWidth: 1, borderColor: k.border, shadowColor: '#000', shadowOpacity: 0.12, shadowRadius: 8, width: '100%', maxWidth: 520, alignSelf: 'center' }}>
          <EmailUpdatesForm {...p} placement="card" dismissLabel={EMAIL_COPY.notNow} />
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

/** Sheet opened from the permanent "Email updates" row in Settings. */
export function EmailUpdatesSheet(p: Omit<EmailFormProps, 'placement' | 'dismissLabel'> & { visible: boolean; background?: string }) {
  const k = p.palette;
  return (
    <Modal visible={p.visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={p.onDismiss}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: p.background ?? k.card }}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 20, paddingTop: 28, width: '100%', maxWidth: 560, alignSelf: 'center' }}>
          <View testID="email-updates-sheet">
            <EmailUpdatesForm {...p} placement="settings" dismissLabel={EMAIL_COPY.close} />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
}
