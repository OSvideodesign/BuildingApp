import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { collection, deleteDoc, doc, getDoc, getDocs } from 'firebase/firestore';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Linking, SafeAreaView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { auth, db } from '../firebaseConfig';

export default function TenantsList() {
  const router = useRouter();
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [tenants, setTenants] = useState([]);
  const [filteredTenants, setFilteredTenants] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => { checkPermissionsAndFetch(); }, []);

  const checkPermissionsAndFetch = async () => {
    setLoading(true);
    try {
      const user = auth.currentUser;
      if (user) {
        if (user.email === 'raz.adini@gmail.com' || user.uid === 'v3Z2MfH8TzeUiXxKieID8F8fIu93') {
          setIsAdmin(true);
        } else {
          const userDoc = await getDoc(doc(db, "users", user.uid));
          if (userDoc.exists() && userDoc.data().role === 'admin') setIsAdmin(true);
        }
      }
      await fetchTenants();
    } catch (error) { console.log(error); } finally { setLoading(false); }
  };

  const fetchTenants = async () => {
    try {
      const list = [];
      const usersSnap = await getDocs(collection(db, "users"));
      usersSnap.forEach((docSnap) => { list.push({ id: docSnap.id, ...docSnap.data() }); });

      const tenantsSnap = await getDocs(collection(db, "tenants"));
      tenantsSnap.forEach((docSnap) => {
        if (!list.find(t => t.id === docSnap.id)) {
          list.push({ id: docSnap.id, ...docSnap.data() });
        }
      });

      list.sort((a, b) => parseInt(a.apartment || 0) - parseInt(b.apartment || 0));
      setTenants(list);
      setFilteredTenants(list);
    } catch (error) { console.error(error); }
  };

  useEffect(() => {
    const filtered = tenants.filter(t => 
      (t.name && t.name.includes(searchQuery)) || 
      (t.apartment && t.apartment.toString().includes(searchQuery))
    );
    setFilteredTenants(filtered);
  }, [searchQuery, tenants]);

  const callNumber = (phone) => { if (phone) Linking.openURL(`tel:${phone}`); };

  const openWhatsApp = (phone) => {
    if (!phone) return;
    let formattedPhone = phone.replace(/\D/g, ''); 
    if (formattedPhone.startsWith('0')) formattedPhone = '972' + formattedPhone.substring(1);
    Linking.openURL(`https://wa.me/${formattedPhone}`);
  };

  const sendEmail = (email) => { if (email) Linking.openURL(`mailto:${email}`); };

  const handleDelete = (id, name, apt) => {
    Alert.alert('מחיקה', `למחוק את דירה ${apt} (${name})?`, [
      { text: 'ביטול', style: 'cancel' },
      { text: 'מחק', style: 'destructive', onPress: async () => {
          try {
            await deleteDoc(doc(db, "users", id));
            await deleteDoc(doc(db, "tenants", id)); 
          } catch(e) {}
          fetchTenants();
      }}
    ]);
  };

  const renderTenantCard = ({ item }) => (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <Text style={styles.apartmentBadge}>דירה {item.apartment || '-'}</Text>
        <View style={styles.headerNameRow}>
          <Text style={styles.tenantName}>{item.name}</Text>
          {isAdmin && (
            <TouchableOpacity onPress={() => handleDelete(item.id, item.name, item.apartment)} style={styles.deleteIcon}>
              <MaterialCommunityIcons name="trash-can-outline" size={22} color="#E53935" />
            </TouchableOpacity>
          )}
        </View>
      </View>

      <View style={styles.cardBody}>
        {item.phone ? (
            <View style={styles.contactRow}>
            <View style={styles.actions}>
                <TouchableOpacity style={styles.waBtn} onPress={() => openWhatsApp(item.phone)}><MaterialCommunityIcons name="whatsapp" size={20} color="#fff" /></TouchableOpacity>
                <TouchableOpacity style={styles.callBtn} onPress={() => callNumber(item.phone)}><MaterialCommunityIcons name="phone" size={20} color="#fff" /></TouchableOpacity>
            </View>
            <Text style={styles.phoneVal}>{item.phone}</Text>
            <Text style={styles.label}>טלפון:</Text>
            </View>
        ) : null}

        {/* פה הוספנו את שם בן הזוג כדי שיראו אותו! */}
        {item.phone2 || item.partnerPhone ? (
          <View style={styles.contactRow}>
            <View style={styles.actions}>
              <TouchableOpacity style={styles.waBtn} onPress={() => openWhatsApp(item.phone2 || item.partnerPhone)}><MaterialCommunityIcons name="whatsapp" size={20} color="#fff" /></TouchableOpacity>
              <TouchableOpacity style={styles.callBtn} onPress={() => callNumber(item.phone2 || item.partnerPhone)}><MaterialCommunityIcons name="phone" size={20} color="#fff" /></TouchableOpacity>
            </View>
            <Text style={styles.phoneVal}>{item.phone2 || item.partnerPhone}</Text>
            <Text style={styles.label}>{item.partnerName ? item.partnerName : 'בן/בת זוג'}:</Text>
          </View>
        ) : null}

        {item.email ? (
          <TouchableOpacity style={styles.contactRow} onPress={() => sendEmail(item.email)}>
            <MaterialCommunityIcons name="email-outline" size={18} color="#3F51B5" style={{marginRight: 10}} />
            <Text style={[styles.phoneVal, {color: '#3F51B5'}]}>{item.email}</Text>
            <Text style={styles.label}>אימייל:</Text>
          </TouchableOpacity>
        ) : null}

        {item.status === 'renter' ? (
          <View style={styles.renterSection}>
            <Text style={styles.renterTag}>שוכר</Text>
            <Text style={styles.landlordText}>בעלים: {item.landlordName} ({item.landlordPhone})</Text>
          </View>
        ) : (
            item.status === 'owner' ? <Text style={styles.ownerTag}>בבעלות הדייר</Text> : null
        )}
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}><MaterialCommunityIcons name="arrow-right" size={28} color="#fff" /></TouchableOpacity>
        <Text style={styles.title}>ספר טלפונים דיירים</Text>
      </View>

      <View style={styles.topIcon}><View style={styles.iconCircle}><MaterialCommunityIcons name="contacts" size={50} color="#FF9800" /></View></View>

      <View style={styles.searchContainer}>
        <TextInput style={styles.searchInput} placeholder="חיפוש לפי שם או דירה..." value={searchQuery} onChangeText={setSearchQuery} textAlign="right" />
        <MaterialCommunityIcons name="magnify" size={24} color="#666" style={{marginLeft: 10}} />
      </View>

      {loading ? <ActivityIndicator size="large" color="#fff" style={{marginTop: 20}} /> : (
        <FlatList data={filteredTenants} keyExtractor={(item) => item.id} renderItem={renderTenantCard} contentContainerStyle={{padding: 15, paddingBottom: 50}} />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#3F51B5' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', padding: 20, paddingTop: 40 },
  backButton: { position: 'absolute', right: 20, top: 40 },
  title: { fontSize: 22, fontWeight: 'bold', color: '#fff' },
  topIcon: { alignItems: 'center', marginBottom: 15 },
  iconCircle: { backgroundColor: '#fff', width: 80, height: 80, borderRadius: 40, justifyContent: 'center', alignItems: 'center', elevation: 5 },
  searchContainer: { flexDirection: 'row-reverse', alignItems: 'center', backgroundColor: '#fff', marginHorizontal: 15, paddingHorizontal: 15, borderRadius: 10, height: 50, marginBottom: 10 },
  searchInput: { flex: 1, fontSize: 16 },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 15, marginBottom: 15, elevation: 3 },
  cardHeader: { flexDirection: 'row-reverse', justifyContent: 'space-between', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: '#eee', paddingBottom: 10, marginBottom: 10 },
  apartmentBadge: { backgroundColor: '#3F51B5', color: '#fff', paddingHorizontal: 12, paddingVertical: 4, borderRadius: 20, fontWeight: 'bold' },
  headerNameRow: { flexDirection: 'row', alignItems: 'center' },
  tenantName: { fontSize: 18, fontWeight: 'bold', color: '#333' },
  deleteIcon: { marginLeft: 15 },
  cardBody: { alignItems: 'flex-end' },
  contactRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', marginBottom: 12, width: '100%' },
  actions: { flexDirection: 'row', alignItems: 'center' },
  waBtn: { backgroundColor: '#25D366', padding: 6, borderRadius: 20, marginRight: 8 },
  callBtn: { backgroundColor: '#4CAF50', padding: 6, borderRadius: 20 },
  phoneVal: { flex: 1, textAlign: 'right', marginRight: 10, fontSize: 16, color: '#333' },
  label: { textAlign: 'right', fontSize: 14, color: '#777', fontWeight: 'bold' },
  renterSection: { backgroundColor: '#FFF3E0', padding: 10, borderRadius: 8, width: '100%', marginTop: 5, borderWidth: 1, borderColor: '#FFE0B2' },
  renterTag: { color: '#FF9800', fontWeight: 'bold', fontSize: 14, textAlign: 'right', marginBottom: 4 },
  landlordText: { color: '#555', fontSize: 14, textAlign: 'right' },
  ownerTag: { alignSelf: 'flex-end', color: '#4CAF50', fontSize: 12, fontWeight: 'bold', marginTop: 5 }
});