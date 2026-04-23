import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Image,
    Platform,
    SafeAreaView,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View
} from 'react-native';
import { auth, db } from '../firebaseConfig';

export default function BuildingInfo() {
  const router = useRouter();
  const [info, setInfo] = useState('');
  const [noticeImage, setNoticeImage] = useState(''); 
  const [base64Data, setBase64Data] = useState(''); 
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    checkRoleAndFetchData();
  }, []);

  const checkRoleAndFetchData = async () => {
    try {
      const user = auth.currentUser;
      if (!user) return;

      if (user.uid === 'v3Z2MfH8TzeUiXxKieID8F8fIu93' || user.email === 'raz.adini@gmail.com') {
        setIsAdmin(true);
      } else {
        const userDoc = await getDoc(doc(db, "users", user.uid));
        if (userDoc.exists()) {
          setIsAdmin(userDoc.data()?.role === 'admin');
        } else {
          setIsAdmin(true); 
        }
      }

      const infoDoc = await getDoc(doc(db, "settings", "buildingInfo"));
      if (infoDoc.exists()) {
        const data = infoDoc.data();
        setInfo(data.content || '');
        setNoticeImage(data.noticeImage || ''); 
      }
    } catch (e) { 
      console.log(e); 
    } finally {
      setLoading(false);
    }
  };

  const pickNoticeImage = async () => {
    try {
      let result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: Platform.OS !== 'web',
        quality: 0.1, 
        base64: true,
      });

      if (!result.canceled) {
        setNoticeImage(result.assets[0].uri); 
        if (result.assets[0].base64) {
          setBase64Data(`data:image/jpeg;base64,${result.assets[0].base64}`); 
        }
      }
    } catch (error) {
      if (Platform.OS === 'web') window.alert("שגיאה בפתיחת הגלריה");
      else Alert.alert('שגיאה', 'לא ניתן לפתוח את הגלריה');
    }
  };

  const saveInfo = async () => {
    if (isSaving) return;
    setIsSaving(true);

    try {
      let finalImageUrl = noticeImage;
      if (base64Data) {
        finalImageUrl = base64Data;
      }

      await setDoc(doc(db, "settings", "buildingInfo"), { 
        content: info, 
        noticeImage: finalImageUrl, 
        lastUpdated: new Date().toISOString() 
      }, { merge: true }); 
      
      const msg = 'הודעת ועד הבית פורסמה בהצלחה!';
      if (Platform.OS === 'web') window.alert(msg);
      else Alert.alert('הצלחה', msg);
      
      setBase64Data(''); // איפוס אחרי שמירה
    } catch (e) { 
      console.error(e);
      const errMsg = `שגיאה בשמירה: ${e.message}`;
      if (Platform.OS === 'web') window.alert(errMsg);
      else Alert.alert('שגיאה', errMsg);
    } finally {
      setIsSaving(false);
    }
  };

  if (loading) return <View style={styles.center}><ActivityIndicator size="large" color="#fff" /></View>;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <MaterialCommunityIcons name="arrow-right" size={28} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.title}>לוח מודעות</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        
        {/* תצוגה מקדימה - גם המנהל רואה מה מפורסם עכשיו */}
        <View style={styles.previewCard}>
          <Text style={styles.previewTag}>מודעה פעילה כרגע:</Text>
          {info ? <Text style={styles.infoDisplay}>{info}</Text> : <Text style={styles.emptyMsg}>אין טקסט מפורסם</Text>}
          {noticeImage ? (
            <Image source={{ uri: noticeImage }} style={styles.tenantNoticeImage} resizeMode="contain" />
          ) : <Text style={styles.emptyMsg}>אין תמונה מפורסמת</Text>}
        </View>

        {/* פאנל ניהול - רק למנהל */}
        {isAdmin && (
          <View style={styles.adminPanel}>
            <Text style={styles.cardTitle}>עריכת לוח מודעות</Text>
            <TextInput
              style={styles.inputArea}
              multiline
              numberOfLines={6}
              placeholder="עדכן את תוכן המודעה..."
              value={info}
              onChangeText={setInfo}
              textAlign="right"
            />

            <View style={styles.imageSection}>
              <Text style={styles.cardTitleSmall}>החלפת תמונה</Text>
              {noticeImage ? (
                <View style={styles.previewBox}>
                  <TouchableOpacity style={styles.removeBtn} onPress={() => { setNoticeImage(''); setBase64Data(''); }}>
                    <Text style={styles.removeBtnText}>הסר תמונה קיימת</Text>
                  </TouchableOpacity>
                </View>
              ) : null}
              
              <TouchableOpacity style={styles.uploadNoticeBtn} onPress={pickNoticeImage}>
                <MaterialCommunityIcons name="image-plus" size={24} color="#3F51B5" />
                <Text style={styles.uploadBtnText}>בחר תמונה חדשה</Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity style={styles.saveBtn} onPress={saveInfo} disabled={isSaving}>
              {isSaving ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveBtnText}>פרסם עדכון ללוח</Text>}
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#3F51B5' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#3F51B5' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', padding: 20, paddingTop: 40 },
  backButton: { position: 'absolute', right: 20, top: 40 },
  title: { fontSize: 22, fontWeight: 'bold', color: '#fff' },
  content: { padding: 15 },
  previewCard: { backgroundColor: '#fff', borderRadius: 15, padding: 20, marginBottom: 20, elevation: 5 },
  previewTag: { color: '#4CAF50', fontWeight: 'bold', fontSize: 12, marginBottom: 10, textAlign: 'right' },
  adminPanel: { backgroundColor: '#f9f9f9', borderRadius: 15, padding: 20, borderTopWidth: 4, borderTopColor: '#FF9800' },
  cardTitle: { fontSize: 18, fontWeight: 'bold', color: '#3F51B5', textAlign: 'center', marginBottom: 15 },
  cardTitleSmall: { fontSize: 16, fontWeight: 'bold', color: '#333', textAlign: 'right', marginBottom: 5 },
  inputArea: { backgroundColor: '#fff', borderRadius: 10, padding: 15, minHeight: 120, textAlignVertical: 'top', borderWidth: 1, borderColor: '#ddd', fontSize: 16 },
  saveBtn: { backgroundColor: '#4CAF50', padding: 15, borderRadius: 10, marginTop: 20, alignItems: 'center' },
  saveBtnText: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
  infoDisplay: { fontSize: 17, lineHeight: 26, textAlign: 'right', color: '#333', marginBottom: 15, fontWeight: '500' },
  emptyMsg: { textAlign: 'center', color: '#aaa', fontStyle: 'italic', marginVertical: 10 },
  imageSection: { marginTop: 15, paddingTop: 15, borderTopWidth: 1, borderTopColor: '#eee' },
  uploadNoticeBtn: { flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'center', backgroundColor: '#E8EAF6', borderWidth: 1, borderColor: '#3F51B5', borderStyle: 'dashed', padding: 12, borderRadius: 10, marginTop: 10 },
  uploadBtnText: { color: '#3F51B5', fontWeight: 'bold', marginRight: 10 },
  removeBtn: { padding: 8, backgroundColor: '#ffebee', borderRadius: 8, alignSelf: 'flex-end', marginBottom: 10 },
  removeBtnText: { color: '#E53935', fontSize: 12 },
  tenantNoticeImage: { width: '100%', height: 300, borderRadius: 10, marginTop: 10, backgroundColor: '#f0f0f0' }
});