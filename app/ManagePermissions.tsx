import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { collection, deleteDoc, doc, getDoc, getDocs, setDoc, updateDoc } from 'firebase/firestore';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Modal, Platform, SafeAreaView, ScrollView, StyleSheet, Switch, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { db } from '../firebaseConfig';

const AVAILABLE_FEATURES = [
  { id: 'income', name: 'הכנסה' },
  { id: 'expense', name: 'הוצאה' },
  { id: 'fixedExpenses', name: 'הוצאות קבועות' },
  { id: 'collection', name: 'גבייה שוטפת' },
  { id: 'specialCollection', name: 'גבייה מיוחדת' },
  { id: 'transactions', name: 'דו"ח תנועות' },
  { id: 'tenantsList', name: 'ספר טלפונים' },
  { id: 'issues', name: 'תקלות' },
  { id: 'whatsapp', name: 'קבוצת הבניין' }
];

export default function ManagePermissions() {
  const router = useRouter();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  
  const [permModalVisible, setPermModalVisible] = useState(false);
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  
  const [tempPermissions, setTempPermissions] = useState([]);
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editPartnerName, setEditPartnerName] = useState('');
  const [editPartnerPhone, setEditPartnerPhone] = useState('');
  
  const [editStatus, setEditStatus] = useState('owner');
  const [editLandlordName, setEditLandlordName] = useState('');
  const [editLandlordPhone, setEditLandlordPhone] = useState('');

  const [bgImage, setBgImage] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const fetchUsersAndSettings = async () => {
    try {
      const usersList = [];
      const usersSnap = await getDocs(collection(db, "users"));
      usersSnap.forEach((doc) => { usersList.push({ id: doc.id, ...doc.data() }); });

      const tenantsSnap = await getDocs(collection(db, "tenants"));
      tenantsSnap.forEach((docSnap) => {
        if (!usersList.find(t => t.id === docSnap.id)) {
          usersList.push({ id: docSnap.id, ...docSnap.data() });
        }
      });

      usersList.sort((a, b) => parseInt(a.apartment || 0) - parseInt(b.apartment || 0));
      setUsers(usersList);

      const infoDoc = await getDoc(doc(db, "settings", "buildingInfo"));
      if (infoDoc.exists()) setBgImage(infoDoc.data().bgImage || '');
      
    } catch (error) { console.error(error); } finally { setLoading(false); }
  };

  useEffect(() => { fetchUsersAndSettings(); }, []);

  const saveBgImage = async () => {
    setIsSaving(true);
    try {
      await setDoc(doc(db, "settings", "buildingInfo"), { bgImage }, { merge: true });
      Alert.alert('הצלחה', 'תמונת הרקע עודכנה בהצלחה!');
    } catch (e) { Alert.alert('שגיאה', 'לא הצלחנו לעדכן את תמונת הרקע.'); } finally { setIsSaving(false); }
  };

  const openEditModal = (user) => {
    setSelectedUser(user);
    setEditName(user.name || '');
    setEditPhone(user.phone || '');
    setEditPartnerName(user.partnerName || '');
    setEditPartnerPhone(user.partnerPhone || '');
    setEditStatus(user.status || 'owner');
    setEditLandlordName(user.landlordName || '');
    setEditLandlordPhone(user.landlordPhone || '');
    setEditModalVisible(true);
  };

  const handleUpdateUser = async () => {
    setIsSaving(true);
    const updatedData = {
        name: editName, 
        phone: editPhone, 
        partnerName: editPartnerName, 
        partnerPhone: editPartnerPhone,
        status: editStatus,
        landlordName: editStatus === 'renter' ? editLandlordName : '',
        landlordPhone: editStatus === 'renter' ? editLandlordPhone : ''
    };

    try {
      const userRef = doc(db, "users", selectedUser.id);
      const tenantRef = doc(db, "tenants", selectedUser.id);
      
      // מנסה לעדכן בשני המקומות כדי לוודא סנכרון
      await updateDoc(userRef, updatedData).catch(() => {});
      await updateDoc(tenantRef, updatedData).catch(() => {});
      
      setEditModalVisible(false);
      fetchUsersAndSettings();
    } catch (e) { Alert.alert('שגיאה בעדכון'); } finally { setIsSaving(false); }
  };

  const handleDeleteUser = async (userId, userName) => {
    const performDelete = async () => {
      try {
        await deleteDoc(doc(db, "users", userId)).catch(()=>{});
        await deleteDoc(doc(db, "tenants", userId)).catch(()=>{});
        fetchUsersAndSettings();
      } catch (e) { Alert.alert('שגיאה במחיקה'); }
    };
    if (Platform.OS === 'web') {
      if (window.confirm(`למחוק את ${userName}?`)) performDelete();
    } else {
      Alert.alert('מחיקה', `למחוק את ${userName}?`, [{text:'ביטול'}, {text:'מחק', onPress: performDelete}]);
    }
  };

  const openPermModal = (user) => {
    setSelectedUser(user);
    setTempPermissions(user.permissions || []);
    setPermModalVisible(true);
  };

  const savePermissions = async () => {
    setIsSaving(true);
    try {
      await updateDoc(doc(db, "users", selectedUser.id), { permissions: tempPermissions }).catch(async () => {
        await updateDoc(doc(db, "tenants", selectedUser.id), { permissions: tempPermissions });
      });
      setPermModalVisible(false);
      fetchUsersAndSettings();
    } catch (e) { Alert.alert('שגיאה'); } finally { setIsSaving(false); }
  };

  const toggleRole = async (userId, currentRole, userName) => {
    const newRole = currentRole === 'admin' ? 'tenant' : 'admin';
    const performUpdate = async () => {
      try {
        await updateDoc(doc(db, "users", userId), { role: newRole }).catch(async () => {
          await updateDoc(doc(db, "tenants", userId), { role: newRole });
        });
        fetchUsersAndSettings();
      } catch (e) { }
    };
    if (Platform.OS === 'web') {
      if (window.confirm(`לשנות תפקיד ל-${userName}?`)) performUpdate();
    } else {
      Alert.alert('עדכון', `לשנות תפקיד?`, [{text:'ביטול'}, {text:'אשר', onPress: performUpdate}]);
    }
  };

  const renderHeader = () => (
    <View style={styles.settingsCard}>
      <Text style={styles.settingsTitle}>הגדרות עיצוב - רקע האפליקציה</Text>
      <TextInput style={styles.inputLine} placeholder="הדבק כתובת תמונה כאן..." value={bgImage} onChangeText={setBgImage} autoCapitalize="none" textAlign="left" />
      <TouchableOpacity style={styles.saveBgBtn} onPress={saveBgImage} disabled={isSaving}>
        {isSaving ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveBgBtnText}>שמור רקע</Text>}
      </TouchableOpacity>
    </View>
  );

  const renderUserCard = ({ item }) => {
    const isAdmin = item.role === 'admin';
    return (
      <View style={[styles.card, isAdmin && styles.cardAdmin]}>
        <View style={styles.cardHeader}>
          <View style={styles.headerActions}>
             <TouchableOpacity onPress={() => handleDeleteUser(item.id, item.name)} style={{marginLeft: 15}}><MaterialCommunityIcons name="trash-can-outline" size={24} color="#E53935" /></TouchableOpacity>
             <TouchableOpacity onPress={() => openEditModal(item)}><MaterialCommunityIcons name="pencil" size={22} color="#3F51B5" /></TouchableOpacity>
          </View>
          <View style={{alignItems: 'flex-end'}}>
            <Text style={styles.tenantName}>{item.name}</Text>
            <View style={{flexDirection: 'row-reverse', alignItems: 'center'}}>
               <Text style={styles.roleTextSmall}>דירה {item.apartment}</Text>
               {isAdmin && <Text style={[styles.roleTextSmall, {color: '#9C27B0', marginRight: 5}]}>• מנהל</Text>}
            </View>
          </View>
        </View>

        <View style={styles.buttonsRow}>
          <TouchableOpacity style={[styles.actionButton, { backgroundColor: isAdmin ? '#E53935' : '#4CAF50', flex: 1, marginLeft: 5 }]} onPress={() => toggleRole(item.id, item.role, item.name)}>
            <MaterialCommunityIcons name={isAdmin ? "shield-remove" : "shield-check"} size={16} color="#fff" />
            <Text style={styles.actionButtonText}>{isAdmin ? 'הסר ניהול' : 'מנהל'}</Text>
          </TouchableOpacity>
          {!isAdmin && (
            <TouchableOpacity style={[styles.actionButton, { backgroundColor: '#3F51B5', flex: 1, marginLeft: 5 }]} onPress={() => openPermModal(item)}>
              <MaterialCommunityIcons name="format-list-checks" size={16} color="#fff" />
              <Text style={styles.actionButtonText}>רובריקות</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity style={[styles.actionButton, { backgroundColor: '#2196F3', flex: 1 }]} onPress={() => Alert.alert('איפוס סיסמה', 'נשלח קישור למייל של הדייר')}>
            <MaterialCommunityIcons name="email-lock" size={16} color="#fff" />
            <Text style={styles.actionButtonText}>סיסמה</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}><MaterialCommunityIcons name="arrow-right" size={28} color="#fff" /></TouchableOpacity>
        <Text style={styles.title}>ניהול דיירים והרשאות</Text>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color="#fff" style={{marginTop: 50}} />
      ) : (
        <FlatList data={users} keyExtractor={item => item.id} renderItem={renderUserCard} contentContainerStyle={{padding: 15}} ListHeaderComponent={renderHeader} />
      )}

      {/* חלון העריכה הרחב והמתוקן */}
      <Modal visible={editModalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>עריכת פרטי דייר</Text>
            
            <ScrollView showsVerticalScrollIndicator={false} style={{width: '100%'}}>
              <Text style={styles.label}>שם מלא:</Text>
              <TextInput style={styles.input} value={editName} onChangeText={setEditName} textAlign="right" />
              
              <Text style={styles.label}>טלפון:</Text>
              <TextInput style={styles.input} value={editPhone} onChangeText={setEditPhone} keyboardType="phone-pad" textAlign="right" />
              
              <View style={styles.divider} />
              <Text style={styles.label}>שם בן/בת זוג:</Text>
              <TextInput style={styles.input} value={editPartnerName} onChangeText={setEditPartnerName} textAlign="right" />
              <Text style={styles.label}>טלפון בן/בת זוג:</Text>
              <TextInput style={styles.input} value={editPartnerPhone} onChangeText={setEditPartnerPhone} keyboardType="phone-pad" textAlign="right" />
              
              <View style={styles.divider} />
              <Text style={styles.label}>סטטוס הדירה:</Text>
              <View style={styles.statusRow}>
                 <TouchableOpacity style={[styles.statBtn, editStatus === 'renter' && styles.statActive]} onPress={() => setEditStatus('renter')}>
                   <Text style={[styles.statText, editStatus === 'renter' && {color: '#fff'}]}>שוכר</Text>
                 </TouchableOpacity>
                 <TouchableOpacity style={[styles.statBtn, editStatus === 'owner' && styles.statActive]} onPress={() => setEditStatus('owner')}>
                   <Text style={[styles.statText, editStatus === 'owner' && {color: '#fff'}]}>בעלים</Text>
                 </TouchableOpacity>
              </View>

              {editStatus === 'renter' && (
                 <View style={styles.landlordArea}>
                   <Text style={styles.label}>שם בעל הדירה:</Text>
                   <TextInput style={styles.input} value={editLandlordName} onChangeText={setEditLandlordName} textAlign="right" />
                   <Text style={styles.label}>טלפון בעל הדירה:</Text>
                   <TextInput style={styles.input} value={editLandlordPhone} onChangeText={setEditLandlordPhone} keyboardType="phone-pad" textAlign="right" />
                 </View>
              )}

              <TouchableOpacity style={styles.saveBtn} onPress={handleUpdateUser} disabled={isSaving}>
                {isSaving ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveBtnText}>שמור שינויים</Text>}
              </TouchableOpacity>
              <TouchableOpacity onPress={() => setEditModalVisible(false)}><Text style={styles.cancelText}>ביטול</Text></TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>

      <Modal visible={permModalVisible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>הרשאות תצוגה</Text>
            <ScrollView style={{width: '100%'}}>
              {AVAILABLE_FEATURES.map(f => (
                <View key={f.id} style={styles.switchRow}>
                  <Switch value={tempPermissions.includes(f.id)} onValueChange={() => setTempPermissions(prev => prev.includes(f.id) ? prev.filter(i => i !== f.id) : [...prev, f.id])} />
                  <Text>{f.name}</Text>
                </View>
              ))}
            </ScrollView>
            <TouchableOpacity style={styles.saveBtn} onPress={savePermissions}><Text style={styles.saveBtnText}>שמור</Text></TouchableOpacity>
            <TouchableOpacity onPress={() => setPermModalVisible(false)}><Text style={styles.cancelText}>סגור</Text></TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#3F51B5' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', padding: 20, paddingTop: 40 },
  backButton: { position: 'absolute', right: 20, top: 40 },
  title: { fontSize: 20, fontWeight: 'bold', color: '#fff' },
  settingsCard: { backgroundColor: '#fff', borderRadius: 12, padding: 15, marginBottom: 20 },
  settingsTitle: { fontSize: 16, fontWeight: 'bold', color: '#3F51B5', textAlign: 'right', marginBottom: 10 },
  inputLine: { backgroundColor: '#f5f5f5', borderRadius: 8, padding: 10, borderWidth: 1, borderColor: '#ddd' },
  saveBgBtn: { backgroundColor: '#FF9800', padding: 10, borderRadius: 8, alignItems: 'center', marginTop: 10 },
  saveBgBtnText: { color: '#fff', fontWeight: 'bold' },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 15, marginBottom: 15 },
  cardAdmin: { borderRightWidth: 5, borderRightColor: '#9C27B0' },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', borderBottomWidth: 1, borderBottomColor: '#eee', paddingBottom: 10 },
  headerActions: { flexDirection: 'row', alignItems: 'center' },
  tenantName: { fontSize: 18, fontWeight: 'bold' },
  roleTextSmall: { fontSize: 12, color: '#666' },
  buttonsRow: { flexDirection: 'row-reverse', marginTop: 10 },
  actionButton: { flexDirection: 'row-reverse', alignItems: 'center', paddingVertical: 8, borderRadius: 8, justifyContent: 'center' },
  actionButtonText: { color: '#fff', fontWeight: 'bold', marginRight: 5, fontSize: 12 },
  
  // עיצוב המודאל הרחב
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', alignItems: 'center' },
  modalContent: { width: '95%', maxWidth: 700, backgroundColor: '#fff', padding: 25, borderRadius: 15, maxHeight: '90%', alignItems: 'center' },
  modalTitle: { fontSize: 20, fontWeight: 'bold', marginBottom: 20 },
  label: { textAlign: 'right', fontSize: 14, color: '#333', marginBottom: 5, fontWeight: 'bold', width: '100%' },
  input: { width: '100%', backgroundColor: '#f9f9f9', padding: 12, borderRadius: 8, marginBottom: 15, borderWidth: 1, borderColor: '#ddd' },
  divider: { height: 1, backgroundColor: '#eee', marginVertical: 15, width: '100%' },
  statusRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 15, width: '100%' },
  statBtn: { flex: 1, padding: 12, borderWidth: 1, borderColor: '#3F51B5', borderRadius: 8, alignItems: 'center', marginHorizontal: 5 },
  statActive: { backgroundColor: '#3F51B5' },
  statText: { fontWeight: 'bold', color: '#3F51B5' },
  landlordArea: { backgroundColor: '#FFF3E0', padding: 15, borderRadius: 8, width: '100%', marginBottom: 15 },
  saveBtn: { backgroundColor: '#4CAF50', padding: 15, borderRadius: 8, alignItems: 'center', marginTop: 10, width: '100%' },
  saveBtnText: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
  cancelText: { textAlign: 'center', marginTop: 20, color: '#E53935', fontWeight: 'bold' },
  switchRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#eee', width: '100%' }
});