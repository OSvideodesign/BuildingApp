import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { ActivityIndicator, Alert, Image, Platform, SafeAreaView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { auth, sendPasswordResetEmail, signInWithEmailAndPassword } from '../firebaseConfig';

export default function Login() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    if (!email || !password) {
      const msg = 'נא למלא אימייל/טלפון וסיסמה';
      if (Platform.OS === 'web') window.alert(msg);
      else Alert.alert('שגיאה', msg);
      return;
    }
    setLoading(true);
    try {
      let loginIdentifier = email.trim();
      if (!loginIdentifier.includes('@')) {
        const cleanPhone = loginIdentifier.replace(/\D/g, '');
        loginIdentifier = `${cleanPhone}@negev4.com`;
      }
      await signInWithEmailAndPassword(auth, loginIdentifier, password);
      
      // התיקון הקריטי: מפנה לעמוד הראשי החדש ולא לתיקייה שנמחקה
      router.replace('/'); 
      
    } catch (err) {
      const errMsg = 'פרטי התחברות שגויים. בדוק את הטלפון/האימייל והסיסמה.';
      if (Platform.OS === 'web') window.alert(errMsg);
      else Alert.alert('שגיאה', errMsg);
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    if (!email || !email.includes('@')) {
      const msg = 'נא להזין אימייל תקין לאיפוס (למשתמשי טלפון הסיסמה היא 123456)';
      if (Platform.OS === 'web') window.alert(msg);
      else Alert.alert('שגיאה', msg);
      return;
    }
    try {
      await sendPasswordResetEmail(auth, email);
      const msg = 'קישור לאיפוס נשלח למייל שלך';
      if (Platform.OS === 'web') window.alert(msg);
      else Alert.alert('נשלח!', msg);
    } catch (error) {
      const msg = 'לא מצאנו משתמש עם המייל הזה';
      if (Platform.OS === 'web') window.alert(msg);
      else Alert.alert('שגיאה', msg);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.formContainer}>
        <Image 
          source={require('../assets/icon_v3.png')} 
          style={styles.logo} 
          resizeMode="contain" 
        />
        <Text style={styles.title}>הנגב 4 - כניסה</Text>
        <TextInput
          style={styles.input}
          placeholder="אימייל או מספר טלפון"
          placeholderTextColor="#999"
          value={email}
          onChangeText={setEmail}
          textAlign="right"
        />
        <TextInput
          style={styles.input}
          placeholder="סיסמה"
          placeholderTextColor="#999"
          secureTextEntry
          value={password}
          onChangeText={setPassword}
          textAlign="right"
        />
        <TouchableOpacity style={styles.loginButton} onPress={handleLogin} disabled={loading}>
          {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.loginButtonText}>התחבר</Text>}
        </TouchableOpacity>
        <TouchableOpacity style={styles.forgotBtn} onPress={handleForgotPassword}>
          <Text style={styles.forgotBtnText}>שכחתי סיסמה</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#3F51B5', justifyContent: 'center', alignItems: 'center' },
  formContainer: { width: '90%', maxWidth: 400, backgroundColor: '#fff', padding: 25, borderRadius: 15, elevation: 5, alignItems: 'center' },
  logo: { width: 120, height: 120, marginBottom: 15, borderRadius: 15 },
  title: { fontSize: 24, fontWeight: 'bold', color: '#333', textAlign: 'center', marginBottom: 30 },
  input: { width: '100%', backgroundColor: '#f5f5f5', padding: 15, borderRadius: 10, marginBottom: 15, fontSize: 16, borderWidth: 1, borderColor: '#e0e0e0' },
  loginButton: { width: '100%', backgroundColor: '#4CAF50', padding: 15, borderRadius: 10, alignItems: 'center', marginTop: 10 },
  loginButtonText: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
  forgotBtn: { marginTop: 20 },
  forgotBtnText: { color: '#3F51B5', fontSize: 14, fontWeight: 'bold' }
});