import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { addDoc, collection, getDocs } from 'firebase/firestore';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, SafeAreaView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { db } from '../firebaseConfig';

export default function SpecialCollection() {
  const router = useRouter();
  const [tenants, setTenants] = useState([]);
  const [loading, setLoading] = useState(true);
  
  const [projectTitle, setProjectTitle] = useState('');
  const [totalAmount, setTotalAmount] = useState('');
  const [paidTenants, setPaidTenants] = useState([]); 

  const fetchTenants = async () => {
    try {
      const querySnapshot = await getDocs(collection(db, "users"));
      const tenantsList = [];
      querySnapshot.forEach((doc) => {
        tenantsList.push({ id: doc.id, ...doc.data() });
      });
      
      tenantsList.sort((a, b) => parseInt(a.apartment || 0) - parseInt(b.apartment || 0));
      setTenants(tenantsList);
    } catch (error) {
      Alert.alert('שגיאה', 'לא ניתן למשוך את רשימת הדיירים.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTenants();
  }, []);

  const activeTenantsCount = tenants.length;
  const amountPerTenant = totalAmount && !isNaN(totalAmount) && activeTenantsCount > 0
    ? (parseFloat(totalAmount) / activeTenantsCount).toFixed(2)
    : 0;

  const handleMarkPaid = async (tenant) => {
    if (!projectTitle || !totalAmount) {
      Alert.alert('חסרים פרטים', 'נא להזין כותרת וסכום כולל.');
      return;
    }

    if (paidTenants.includes(tenant.id)) {
      Alert.alert('שים לב', 'כבר סימנת שהדייר שילם.');
      return;
    }

    Alert.alert(
      'אישור',
      `לאשר קבלת ${amountPerTenant} ₪ מ${tenant.name} עבור ${projectTitle}?`,
      [
        { text: 'ביטול', style: 'cancel' },
        {
          text: 'אשר',
          onPress: async () => {
            try {
              await addDoc(collection(db, "transactions"), {
                type: 'income',
                amount: parseFloat(amountPerTenant),
                description: `גבייה מיוחדת: ${projectTitle} - דירה ${tenant.apartment} (${tenant.name})`,
                createdAt: new Date().toISOString(),
              });
              setPaidTenants([...paidTenants, tenant.id]);
            } catch (error) {
              Alert.alert('שגיאה', 'לא הצלחנו לרשום את התשלום.');
            }
          }
        }
      ]
    );
  };

  const renderTenantCard = ({ item }) => {
    const hasPaid = paidTenants.includes(item.id);

    return (
      <View style={[styles.card, hasPaid && styles.cardPaid]}>
        <View style={styles.cardHeader}>
          <Text style={styles.apartmentBadge}>דירה {item.apartment}</Text>
          <Text style={styles.tenantName}>{item.name}</Text>
        </View>

        <View style={styles.cardFooter}>
          <Text style={styles.amountToPayText}>
            חלקו: <Text style={styles.boldAmount}>₪ {amountPerTenant}</Text>
          </Text>
          <TouchableOpacity 
            style={[styles.actionButton, { backgroundColor: hasPaid ? '#4CAF50' : '#7289DA' }]} 
            onPress={() => handleMarkPaid(item)}
          >
            <MaterialCommunityIcons name={hasPaid ? "check-circle" : "cash-plus"} size={20} color="#fff" />
            <Text style={styles.actionButtonText}>{hasPaid ? "שולם" : "סמן כשולם"}</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <MaterialCommunityIcons name="arrow-right" size={28} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.title}>גבייה מיוחדת</Text>
      </View>

      <View style={styles.projectForm}>
        {/* האייקון הגדול שהוספנו */}
        <View style={styles.iconContainer}>
          <MaterialCommunityIcons name="bullhorn" size={60} color="#2C5F91" />
        </View>

        <Text style={styles.label}>שם הפרויקט / סיבת הגבייה:</Text>
        <TextInput style={styles.input} placeholder="לדוגמה: זיפות גג" value={projectTitle} onChangeText={setProjectTitle} textAlign="right" />

        <Text style={styles.label}>סכום כולל מכלל הבניין (₪):</Text>
        <TextInput style={styles.inputAmount} placeholder="0" value={totalAmount} onChangeText={setTotalAmount} keyboardType="numeric" textAlign="center" />
        
        {activeTenantsCount > 0 && (
          <View style={styles.calculationBox}>
            <Text style={styles.calculationText}>חלוקה ל-{activeTenantsCount} דירות: <Text style={styles.calcHighlight}>₪ {amountPerTenant}</Text> לדירה</Text>
          </View>
        )}
      </View>

      {loading ? (
        <ActivityIndicator size="large" color="#fff" style={{marginTop: 20}} />
      ) : (
        <FlatList data={tenants} keyExtractor={(item) => item.id} renderItem={renderTenantCard} contentContainerStyle={styles.listContent} />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#3F51B5' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', padding: 20, paddingTop: 40, position: 'relative' },
  backButton: { position: 'absolute', right: 20, top: 40, zIndex: 1 },
  title: { fontSize: 24, fontWeight: 'bold', color: '#fff' },
  projectForm: { backgroundColor: '#fff', marginHorizontal: 15, padding: 20, borderRadius: 15, elevation: 5, marginBottom: 10 },
  iconContainer: { alignItems: 'center', marginBottom: 20 },
  label: { fontSize: 14, fontWeight: 'bold', color: '#555', textAlign: 'right', marginBottom: 5 },
  input: { backgroundColor: '#f5f5f5', padding: 12, borderRadius: 8, marginBottom: 15, fontSize: 16, borderWidth: 1, borderColor: '#e0e0e0' },
  inputAmount: { backgroundColor: '#3F51B5', color: '#fff', padding: 15, borderRadius: 8, fontSize: 24, fontWeight: 'bold', marginBottom: 10 },
  calculationBox: { backgroundColor: '#E8EAF6', padding: 10, borderRadius: 8, alignItems: 'center' },
  calculationText: { color: '#3F51B5', fontSize: 16, fontWeight: '500' },
  calcHighlight: { fontWeight: 'bold', fontSize: 18 },
  listContent: { padding: 15, paddingBottom: 30 },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 15, marginBottom: 15, elevation: 2 },
  cardPaid: { backgroundColor: '#F1F8E9', borderColor: '#4CAF50', borderWidth: 1 },
  cardHeader: { flexDirection: 'row-reverse', justifyContent: 'flex-start', alignItems: 'center', marginBottom: 15 },
  apartmentBadge: { backgroundColor: '#3F51B5', color: '#fff', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20, fontWeight: 'bold', marginLeft: 10 },
  tenantName: { fontSize: 18, fontWeight: 'bold', color: '#333' },
  cardFooter: { flexDirection: 'row-reverse', justifyContent: 'space-between', alignItems: 'center', borderTopWidth: 1, borderTopColor: '#eee', paddingTop: 15 },
  amountToPayText: { fontSize: 14, color: '#555' },
  boldAmount: { fontSize: 18, fontWeight: 'bold', color: '#E53935' },
  actionButton: { flexDirection: 'row-reverse', alignItems: 'center', paddingVertical: 10, paddingHorizontal: 15, borderRadius: 8 },
  actionButtonText: { color: '#fff', fontWeight: 'bold', marginRight: 5, fontSize: 14 },
});