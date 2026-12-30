// Sign in with an email code, the same way as the web app (invite-only).
import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { smooth } from '../components/motion';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { Button, Muted } from '../components/ui';
import { niceError, useAuth } from '../lib/auth';
import { useSwitcher } from '../lib/switcher';
import { fonts, useTheme, radius } from '../lib/theme';
import { t } from '../shared/strings';

export default function SignIn() {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const { session, me, sendCode, verifyCode } = useAuth();
  const { accounts, switchTo } = useSwitcher();
  const [step, setStep] = useState<'email' | 'code'>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  // signed in and profile loaded: go to the right tabs
  useEffect(() => { if (session && me) router.replace(me.role === 'coach' ? '/clients' : '/today'); }, [session, me]);

  const run = async (fn: () => Promise<void>) => {
    setBusy(true); setErr('');
    try { await fn(); } catch (e) { setErr(niceError(e, t)); Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error); } finally { setBusy(false); }
  };
  const field = [styles.field, { borderColor: c.line, color: c.ink, backgroundColor: c.bg }];

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: c.page }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 60, paddingHorizontal: 24, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
        <View style={[styles.logo, { backgroundColor: c.red }]}><Text style={styles.logoText}>BBR</Text></View>
        <Text style={[styles.title, { color: c.ink }]}>{t('log_in')}</Text>
        {step === 'email' ? (
          <>
            <Muted>{t('login_sub')}</Muted>
            {accounts.length ? (
              <>
                <Text style={[styles.label, { color: c.ink }]}>{t('saved_accounts')}</Text>
                {accounts.map(a => <Button key={a.id} kind="ghost" title={t('continue_as', { name: a.name })} onPress={() => switchTo(a)} />)}
                <Muted style={{ textAlign: 'center', marginVertical: 6 }}>{t('or_new_login')}</Muted>
              </>
            ) : null}
            <Text style={[styles.label, { color: c.ink }]}>{t('email')}</Text>
            <TextInput style={field} value={email} onChangeText={setEmail} autoCapitalize="none" autoCorrect={false} keyboardType="email-address" textContentType="emailAddress" autoComplete="email" returnKeyType="send"
              onSubmitEditing={() => email && run(async () => { await sendCode(email); smooth(); setStep('code'); })} placeholder="you@example.com" placeholderTextColor={c.mut} />
            <Button title={t('send_code')} busy={busy} disabled={!email.includes('@')} onPress={() => run(async () => { await sendCode(email); smooth(); setStep('code'); })} />
          </>
        ) : (
          <>
            <Muted>{t('code_sent', { email })}</Muted>
            <Text style={[styles.label, { color: c.ink }]}>{t('code')}</Text>
            <TextInput style={[field, styles.code]} value={code} onChangeText={setCode} keyboardType="number-pad" textContentType="oneTimeCode" autoComplete="one-time-code" maxLength={8} autoFocus
              onSubmitEditing={() => run(() => verifyCode(email, code))} placeholder="123456" placeholderTextColor={c.mut} />
            <Button title={t('log_in')} busy={busy} disabled={code.replace(/\D/g, '').length < 6} onPress={() => run(() => verifyCode(email, code))} />
            <Button title={t('other_email')} kind="ghost" onPress={() => { smooth(); setStep('email'); setCode(''); setErr(''); }} />
          </>
        )}
        {err ? <Text style={[styles.err, { color: c.red }]}>{err}</Text> : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  logo: { width: 72, height: 72, borderRadius: 18, alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 12, marginBottom: 24 },
  logoText: { color: '#fff', fontFamily: fonts.brand, letterSpacing: 3, fontSize: 13 },
  title: { fontFamily: fonts.heading, fontSize: 32, marginBottom: 8 },
  label: { fontFamily: fonts.semibold, fontSize: 14, marginTop: 20, marginBottom: 6 },
  field: { minHeight: 48, borderWidth: 1, borderRadius: radius.ctl, paddingHorizontal: 14, paddingVertical: 13, fontSize: 17, fontFamily: fonts.body },
  code: { letterSpacing: 8, fontSize: 24, fontFamily: fonts.semibold, textAlign: 'center' },
  err: { fontFamily: fonts.medium, marginTop: 14, fontSize: 14 },
});
