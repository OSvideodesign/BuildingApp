import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { getApp, getApps, initializeApp } from 'firebase/app';
import { createUserWithEmailAndPassword, getAuth, sendPasswordResetEmail } from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
import React, { useState } from 'react';
import { ActivityIndicator, Alert, Platform, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { auth, db } from '../firebaseConfig';

export default function AddTenant() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [apartment, setApartment] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState(''); 
  const [partnerName, setPartnerName] = useState('');
  const [partnerPhone, setPartnerPhone] = useState('');
  const [status, setStatus] = useState('owner'); 
  const [landlordName, setLandlordName] = useState('');
  const [landlordPhone, setLandlordPhone] = useState('');
  const [loading, setLoading] = useState(false);

  const handleAddTenant = async () => {
    if (!name || !apartment || !phone) {
      const msg = 'נא למלא את שדות החובה (שם, דירה, טלפון)';
      Platform.OS === 'web' ? window.alert(msg) : Alert.alert('שגיאה', msg);
      return;
    }

    setLoading(true);

    try {
      let finalEmail = email.trim();
      let finalPassword = Math.random().toString(36).slice(-10) + "Aa1@";
      let isPhoneAuth = false;

      if (!finalEmail) {
        const cleanPhone = phone.replace(/\D/g, ''); 
        finalEmail = `${cleanPhone}@negev4.com`;
        finalPassword = "123456"; 
        isPhoneAuth = true;
      }

      let secondaryApp;
      if (getApps().length > 1) {
        secondaryApp = getApp("SecondaryApp");
      } else {
        secondaryApp = initializeApp(auth.app.options, "SecondaryApp");
      }
      const secondaryAuth = getAuth(secondaryApp);

      const userCredential = await createUserWithEmailAndPassword(secondaryAuth, finalEmail, finalPassword);
      const uid = userCredential.user.uid;

      await setDoc(doc(db, 'users', uid), {
        name,
        apartment,
        phone,
        email: isPhoneAuth ? '' : finalEmail, 
        partnerName: partnerName || '',
        partnerPhone: partnerPhone || '', 
        status: status,
        landlordName: status === 'renter' ? landlordName : '',
        landlordPhone: status === 'renter' ? landlordPhone : '',
        role: 'tenant', 
        permissions: ['issues', 'whatsapp'],
        createdAt: new Date().toISOString(),
        balance: 0 
      });

      await secondaryAuth.signOut();

      if (isPhoneAuth) {
        const successMsg = `הדייר נוסף בהצלחה!\n\nפרטי התחברות לדייר:\nטלפון: ${phone}\nסיסמה: 123456`;
        Platform.OS === 'web' ? window.alert(successMsg) : Alert.alert('הצלחה', successMsg);
      } else {
        await sendPasswordResetEmail(auth, finalEmail); 
        const successMsg = 'הדייר נוסף, ונשלח אליו מייל להגדרת סיסמה!';
        Platform.OS === 'web' ? window.alert(successMsg) : Alert.alert('הצלחה', successMsg);
      }
      
      router.back();

    } catch (error: any) {
      console.error(error);
      let errorMessage = 'אירעה שגיאה ביצירת הדייר.';
      if (error.code === 'auth/email-already-in-use') errorMessage = 'האימייל או מספר הטלפון הזה כבר רשום במערכת.';
      Platform.OS === 'web' ? window.alert(`שגיאה: ${errorMessage}`) : Alert.alert('שגיאה', errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* חץ החזרה שהיה חסר */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <MaterialCommunityIcons name="arrow-right" size={28} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>הוספת דייר חדש</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.formContainer}>
          <Text style={styles.sectionTitle}>פרטי הדייר הראשי (חובה):</Text>
          <View style={styles.row}>
            <TextInput style={[styles.input, {flex: 1}]} placeholder="שם משפחה ופרטי" value={name} onChangeText={setName} textAlign="right" />
            <TextInput style={[styles.input, {width: 90, marginLeft: 10}]} placeholder="מס' דירה" value={apartment} onChangeText={setApartment} keyboardType="numeric" textAlign="center" />
          </View>
          <TextInput style={styles.input} placeholder="מספר טלפון" value={phone} onChangeText={setPhone} keyboardType="phone-pad" textAlign="right" />
          <TextInput style={styles.input} placeholder="אימייל להתחברות (אופציונלי)" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" textAlign="right" />
          
          <View style={styles.divider} />
          <Text style={styles.sectionTitle}>פרטי בן/בת זוג (אופציונלי):</Text>
          <TextInput style={styles.input} placeholder="שם בן/בת הזוג" value={partnerName} onChangeText={setPartnerName} textAlign="right" />
          <TextInput style={styles.input} placeholder="טלפון בן/בת הזוג" value={partnerPhone} onChangeText={setPartnerPhone} keyboardType="phone-pad" textAlign="right" />

          <View style={styles.divider} />
          <Text style={styles.sectionTitle}>סטטוס הדירה:</Text>
          <View style={styles.statusRow}>
             <TouchableOpacity style={[styles.statBtn, status === 'renter' && styles.statActive]} onPress={() => setStatus('renter')}>
               <Text style={[styles.statText, status === 'renter' && {color: '#fff'}]}>שכירות (שוכר)</Text>
             </TouchableOpacity>
             <TouchableOpacity style={[styles.statBtn, status === 'owner' && styles.statActive]} onPress={() => setStatus('owner')}>
               <Text style={[styles.statText, status === 'owner' && {color: '#fff'}]}>בבעלות הדייר</Text>
             </TouchableOpacity>
          </View>

          {status === 'renter' && (
            <View style={styles.landlordArea}>
              <Text style={styles.landlordTitle}>פרטי בעל הדירה (המשכיר):</Text>
              <TextInput style={styles.input} placeholder="שם בעל הדירה" value={landlordName} onChangeText={setLandlordName} textAlign="right" />
              <TextInput style={styles.input} placeholder="טלפון בעל הדירה" value={landlordPhone} onChangeText={setLandlordPhone} keyboardType="phone-pad" textAlign="right" />
            </View>
          )}

          <TouchableOpacity style={styles.submitButton} onPress={handleAddTenant} disabled={loading}>
            {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.submitButtonText}>צור דייר במערכת</Text>}
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#3F51B5' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', padding: 20, paddingTop: 40 },
  backButton: { position: 'absolute', right: 20, top: 40 },
  headerTitle: { fontSize: 22, fontWeight: 'bold', color: '#fff' },
  scrollContent: { padding: 20, justifyContent: 'center', flexGrow: 1 },
  formContainer: { backgroundColor: '#fff', padding: 20, borderRadius: 15, elevation: 5 },
  sectionTitle: { fontSize: 16, fontWeight: 'bold', color: '#3F51B5', textAlign: 'right', marginBottom: 10 },
  divider: { height: 1, backgroundColor: '#eee', marginVertical: 15 },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  input: { backgroundColor: '#f9f9f9', padding: 12, borderRadius: 8, marginBottom: 12, fontSize: 16, borderWidth: 1, borderColor: '#e0e0e0' },
  statusRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  statBtn: { flex: 1, padding: 12, borderWidth: 1, borderColor: '#3F51B5', borderRadius: 8, alignItems: 'center', marginHorizontal: 5 },
  statActive: { backgroundColor: '#3F51B5' },
  statText: { fontWeight: 'bold', color: '#3F51B5', fontSize: 16 },
  landlordArea: { backgroundColor: '#FFF3E0', padding: 15, borderRadius: 8, marginTop: 10, marginBottom: 10, borderWidth: 1, borderColor: '#FFE0B2' },
  landlordTitle: { fontSize: 14, fontWeight: 'bold', color: '#FF9800', textAlign: 'right', marginBottom: 10 },
  submitButton: { backgroundColor: '#4CAF50', padding: 15, borderRadius: 8, alignItems: 'center', marginTop: 15 },
  submitButtonText: { color: '#fff', fontSize: 18, fontWeight: 'bold' }
});