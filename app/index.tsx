import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { collection, doc, getDoc, getDocs } from 'firebase/firestore';
import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Dimensions, Image, Linking, SafeAreaView, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { auth, db } from '../firebaseConfig';

const { width } = Dimensions.get('window');

const ActionButton = ({ title, icon, color, onPress }) => (
  <TouchableOpacity style={[styles.card, { backgroundColor: color }]} onPress={onPress} activeOpacity={0.8}>
    <MaterialCommunityIcons name={icon} size={32} color="#fff" />
    <Text style={styles.cardTitle}>{title}</Text>
  </TouchableOpacity>
);

export default function Dashboard() {
  const router = useRouter();
  const [currentDate, setCurrentDate] = useState('');
  const [balance, setBalance] = useState(0);
  const [userRole, setUserRole] = useState(null);
  const [userPermissions, setUserPermissions] = useState([]);
  const [userName, setUserName] = useState('');
  const [loading, setLoading] = useState(true);
  const [bgImageUrl, setBgImageUrl] = useState(null);

  const loadData = async () => {
    try {
      const user = auth.currentUser;
      if (!user) {
        router.replace('/login');
        return;
      }

      if (user.uid === 'v3Z2MfH8TzeUiXxKieID8F8fIu93' || user.email === 'raz.adini@gmail.com') {
        setUserRole('admin');
        setUserName('רז המנהל');
        setUserPermissions([]);
      } else {
        const userDoc = await getDoc(doc(db, "users", user.uid));
        if (userDoc.exists()) {
          const data = userDoc.data();
          setUserRole(data.role);
          setUserPermissions(data.permissions || []);
          setUserName(data.name || 'דייר/ת');
        } else {
          setUserRole('admin');
          setUserPermissions([]);
          setUserName('ועד הבית');
        }
      }

      const querySnapshot = await getDocs(collection(db, "transactions"));
      let currentBalance = 0;
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        if (data.type === 'income') currentBalance += data.amount;
        else if (data.type === 'expense') currentBalance -= data.amount;
      });
      setBalance(currentBalance);

      const infoDoc = await getDoc(doc(db, "settings", "buildingInfo"));
      if (infoDoc.exists() && infoDoc.data().bgImage) {
        setBgImageUrl(infoDoc.data().bgImage);
      } else {
        setBgImageUrl(null);
      }
    } catch (error) {
      console.error("Error fetching data:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setCurrentDate(new Date().toLocaleDateString('he-IL'));
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [])
  );

  const handleLogout = async () => {
    await auth.signOut();
    router.replace('/login');
  };

  if (loading) {
    return (
      <View style={[styles.container, styles.center]}>
        <ActivityIndicator size="large" color="#fff" />
      </View>
    );
  }

  const isAdmin = userRole === 'admin';
  const hasPermission = (feature) => isAdmin || userPermissions.includes(feature);

  return (
    <SafeAreaView style={styles.container}>
      {bgImageUrl && <Image source={{ uri: bgImageUrl }} style={styles.backgroundImage} />}
      <View style={styles.overlay} />

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <TouchableOpacity onPress={handleLogout} style={styles.logoutBtn}>
            <MaterialCommunityIcons name="logout" size={24} color="#fff" />
          </TouchableOpacity>
          <View style={styles.dateBadge}>
            <Text style={styles.dateText}>{currentDate} 📅</Text>
          </View>
          <Text style={styles.welcomeText}>שלום, {userName} 👋</Text>
          <Text style={styles.buildingInfo}>ועד הבית שלנו</Text>
        </View>

        <TouchableOpacity 
          style={styles.balanceContainer} 
          onPress={() => hasPermission('transactions') ? router.push('/Transactions') : null} 
          activeOpacity={hasPermission('transactions') ? 0.7 : 1}
        >
          <Text style={styles.balanceTitle}>יתרה בקופה</Text>
          <Text style={styles.balanceAmount}>₪ {balance.toLocaleString()}</Text>
        </TouchableOpacity>

        {isAdmin && (
          <TouchableOpacity onPress={() => router.push('/AddTenant')} style={styles.addTenantBtn}>
            <Text style={styles.addTenantBtnText}>+ הוסף דייר חדש</Text>
          </TouchableOpacity>
        )}

        <View style={styles.grid}>
          {hasPermission('income') && <ActionButton title="הכנסה" icon="plus-circle-outline" color="#4CAF50" onPress={() => router.push('/Income')} />}
          {hasPermission('expense') && <ActionButton title="הוצאה" icon="cart-outline" color="#E53935" onPress={() => router.push('/Expense')} />}
          {hasPermission('fixedExpenses') && <ActionButton title="הוצאות קבועות" icon="calendar-check" color="#009688" onPress={() => router.push('/FixedExpenses')} />}
          {hasPermission('collection') && <ActionButton title="גבייה שוטפת" icon="currency-usd" color="#7289DA" onPress={() => router.push('/Collection')} />}
          {hasPermission('specialCollection') && <ActionButton title="גבייה מיוחדת" icon="bullhorn-outline" color="#2C5F91" onPress={() => router.push('/SpecialCollection')} />}
          {hasPermission('transactions') && <ActionButton title="דו''ח תנועות" icon="format-list-bulleted" color="#607D8B" onPress={() => router.push('/Transactions')} />}
          {isAdmin && <ActionButton title="ניהול דיירים" icon="shield-account" color="#9C27B0" onPress={() => router.push('/ManagePermissions')} />}
          {hasPermission('tenantsList') && <ActionButton title="ספר טלפונים" icon="contacts" color="#FF9800" onPress={() => router.push('/TenantsList')} />}
          {hasPermission('issues') && <ActionButton title="תקלות" icon="tools" color="#F57C00" onPress={() => router.push('/Issues')} />}
          {hasPermission('whatsapp') && <ActionButton title="קבוצת הבניין" icon="whatsapp" color="#25D366" onPress={() => Linking.openURL('https://chat.whatsapp.com/L75E496YMOpIvEBg03Edqf?mode=gi_t')} />}
          <ActionButton title="לוח מודעות" icon="bulletin-board" color="#FF5722" onPress={() => router.push('/BuildingInfo')} />
          <ActionButton title="חירום ואנשי מקצוע" icon="phone-alert" color="#D32F2F" onPress={() => router.push('/EmergencyContacts')} />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#3F51B5' },
  backgroundImage: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, width: '100%', height: '100%', resizeMode: 'cover' },
  overlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(63, 81, 181, 0.85)' },
  scrollContent: { padding: 20, alignItems: 'center' },
  center: { justifyContent: 'center', alignItems: 'center' },
  header: { width: '100%', alignItems: 'flex-end', marginBottom: 20, marginTop: 20 },
  logoutBtn: { position: 'absolute', left: 0, top: 0, padding: 10 },
  dateBadge: { backgroundColor: 'rgba(0,0,0,0.3)', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, marginBottom: 10 },
  dateText: { color: '#fff', fontSize: 14 },
  welcomeText: { fontSize: 28, fontWeight: 'bold', color: '#fff', textAlign: 'right' },
  buildingInfo: { fontSize: 18, color: '#E0E0E0', textAlign: 'right' },
  balanceContainer: { backgroundColor: 'rgba(255,255,255,0.15)', width: '100%', padding: 15, borderRadius: 10, alignItems: 'center', marginBottom: 15, borderWidth: 1, borderColor: 'rgba(255,255,255,0.3)' },
  balanceTitle: { color: '#E0E0E0', fontSize: 14, marginBottom: 5 },
  balanceAmount: { color: '#fff', fontSize: 32, fontWeight: 'bold' },
  addTenantBtn: { backgroundColor: '#fff', paddingVertical: 12, paddingHorizontal: 30, borderRadius: 8, marginBottom: 25 },
  addTenantBtnText: { color: '#3F51B5', fontWeight: 'bold', fontSize: 16 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', width: '100%' },
  card: { width: (width - 60) / 2, height: 110, borderRadius: 15, justifyContent: 'center', alignItems: 'center', marginBottom: 20, elevation: 5, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.2, shadowRadius: 3 },
  cardTitle: { color: '#fff', fontSize: 16, fontWeight: '600', marginTop: 8, textAlign: 'center' },
});