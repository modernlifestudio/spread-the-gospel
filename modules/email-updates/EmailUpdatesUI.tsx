/**
 * Optional email updates card and Settings sheet. Shared module (modules/email-updates).
 * Minimal layout: one line of copy, one email field, a consent line, Subscribe and Not now.
 */
import React, { useRef, useState } from 'react';
import { ActivityIndicator, Keyboard, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { EMAIL_COPY, isValidEmail, subscribeByEmail, type FetchLike, type SubscribeOutcome } from './emailUpdates';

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
  /** Supply only to try a direct request before opening the subscribe page. */
  fetchFn?: FetchLike;
  browserOpened?: boolean;
  onConfirmSubscribed?: () => void;
  openFallback: (url: string) => Promise<boolean>;
  onOutcome: (outcome: SubscribeOutcome) => void;
  onDismiss: () => void;
  dismissLabel: string;
}


export function EmailUpdatesForm(p: EmailFormProps) {
  const k = p.palette;
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const submitting = useRef(false);
  const [opened, setOpened] = useState(false);
  const [msg, setMsg] = useState<{ text: string; tone: 'good' | 'error' } | null>(null);
  const [done, setDone] = useState(p.subscribed);

  const submit = async () => {
    if (submitting.current) return;
    if (!isValidEmail(email)) { setMsg({ text: EMAIL_COPY.invalid, tone: 'error' }); p.onOutcome({ kind: 'invalid' }); return; }
    submitting.current = true; setBusy(true); setMsg(null);
    Keyboard.dismiss();
    let outcome: SubscribeOutcome;
    try { outcome = await subscribeByEmail(email, p.fetchFn, p.openFallback); }
    catch { outcome = { kind: 'error', reason: 'unexpected' }; }
    submitting.current = false; setBusy(false);
    if (outcome.kind === 'fallback') setOpened(true);
    if (outcome.kind === 'subscribed') { setDone(true); setMsg({ text: EMAIL_COPY.success, tone: 'good' }); }
    else if (outcome.kind === 'fallback') setMsg({ text: EMAIL_COPY.fallback, tone: 'good' });
    else if (outcome.kind === 'invalid') setMsg({ text: EMAIL_COPY.invalid, tone: 'error' });
    else setMsg({ text: EMAIL_COPY.error, tone: 'error' });
    p.onOutcome(outcome);
  };

  const button = (label: string, onPress: () => void, primary: boolean, id: string) => (
    <Pressable testID={id} accessibilityRole="button" onPress={onPress} disabled={busy && primary} style={{ flex: 1, minHeight: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: primary ? k.accent : 'transparent', borderWidth: primary ? 0 : 1, borderColor: k.border, marginHorizontal: 4 }}>
      {busy && primary ? <ActivityIndicator color={k.accentText} /> : <Text maxFontSizeMultiplier={1.3} style={{ color: primary ? k.accentText : k.text, fontWeight: '700', fontSize: 15 }}>{label}</Text>}
    </Pressable>
  );

  return (
    <View>
      <Text maxFontSizeMultiplier={1.3} style={{ color: k.text, fontWeight: '800', fontSize: 17 }}>{EMAIL_COPY.title}</Text>
      {done || p.subscribed ? (
        <Text testID="email-updates-subscribed" maxFontSizeMultiplier={1.3} style={{ color: k.good, marginTop: 6, fontSize: 14 }}>{msg?.text ?? EMAIL_COPY.subscribed}</Text>
      ) : (
        <>
          <Text maxFontSizeMultiplier={1.3} style={{ color: k.sub, marginTop: 4, fontSize: 14 }}>{EMAIL_COPY.body}</Text>
          <TextInput
            testID="email-updates-input"
            value={email}
            onChangeText={(v) => { setEmail(v); if (msg?.tone === 'error') setMsg(null); }}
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
            style={{ marginTop: 10, minHeight: 44, borderWidth: 1, borderColor: k.border, borderRadius: 10, paddingHorizontal: 12, color: k.text, backgroundColor: k.field, fontSize: 16 }}
          />
          <Text maxFontSizeMultiplier={1.3} style={{ color: k.sub, marginTop: 6, fontSize: 12 }}>{EMAIL_COPY.consent}</Text>
        </>
      )}
      {msg && !(done || p.subscribed) ? <Text testID="email-updates-message" accessibilityLiveRegion="polite" maxFontSizeMultiplier={1.3} style={{ color: msg.tone === 'good' ? k.good : k.error, marginTop: 6, fontSize: 13 }}>{msg.text}</Text> : null}
      {(opened || p.browserOpened) && !(done || p.subscribed) && p.onConfirmSubscribed ? (
        <Pressable testID="email-updates-confirm" accessibilityRole="button" onPress={p.onConfirmSubscribed} disabled={busy} style={{ minHeight: 44, alignItems: 'center', justifyContent: 'center', marginTop: 8 }}>
          <Text maxFontSizeMultiplier={1.3} style={{ color: k.accent, fontWeight: '700', fontSize: 15 }}>{EMAIL_COPY.confirm}</Text>
        </Pressable>
      ) : null}
      <View style={{ flexDirection: 'row', marginTop: 12, marginHorizontal: -4 }}>
        {done || p.subscribed ? null : button(EMAIL_COPY.subscribe, submit, true, 'email-updates-subscribe')}
        {button(done || p.subscribed ? EMAIL_COPY.close : p.dismissLabel, p.onDismiss, false, 'email-updates-dismiss')}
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
