import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { collection, deleteDoc, doc, getDoc, getDocs, orderBy, query, updateDoc } from 'firebase/firestore';
import { useCallback, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Dimensions,
    FlatList,
    Image,
    LayoutAnimation,
    Modal,
    Platform,
    SafeAreaView,
    StyleSheet,
    Text,
    TouchableOpacity,
    UIManager,
    View
} from 'react-native';
import { db } from '../firebaseConfig';

const { width, height } = Dimensions.get('window');

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

export default function Transactions() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [groupedTransactions, setGroupedTransactions] = useState([]);
  const [expandedMonths, setExpandedMonths] = useState({});
  const [selectedImage, setSelectedImage] = useState(null); // סטייט חדש לתמונה

  const monthNames = ["ינואר", "פברואר", "מרץ", "אפריל", "מאי", "יוני", "יולי", "אוגוסט", "ספטמבר", "אוקטובר", "נובמבר", "דצמבר"];

  const fetchTransactions = async () => {
    setLoading(true);
    try {
      const q = query(collection(db, "transactions"), orderBy("createdAt", "desc"));
      const querySnapshot = await getDocs(q);
      const list = [];
      querySnapshot.forEach((doc) => {
        list.push({ id: doc.id, ...doc.data() });
      });
      groupTransactions(list);
    } catch (error) {
      Alert.alert('שגיאה', 'לא ניתן למשוך נתונים.');
    } finally {
      setLoading(false);
    }
  };

  const groupTransactions = (list) => {
    const groups = {};
    list.forEach(t => {
      let monthKey = "";
      const monthMatch = t.description.match(/חודש\s+(\d+)/);
      const yearMatch = t.description.match(/לשנת\s+(\d+)/);
      
      if (monthMatch && yearMatch) {
        const targetMonthIndex = parseInt(monthMatch[1]) - 1;
        const targetYear = yearMatch[1];
        monthKey = `${monthNames[targetMonthIndex]} ${targetYear}`;
      } else {
        const date = new Date(t.createdAt);
        monthKey = `${monthNames[date.getMonth()]} ${date.getFullYear()}`;
      }
      
      if (!groups[monthKey]) {
        groups[monthKey] = { title: monthKey, data: [], totalIncome: 0, totalExpense: 0 };
      }
      groups[monthKey].data.push(t);
      if (t.type === 'income') groups[monthKey].totalIncome += t.amount;
      else groups[monthKey].totalExpense += t.amount;
    });

    Object.values(groups).forEach(group => {
      group.data.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    });

    const sortedGroups = Object.values(groups).sort((a, b) => {
        const [monthA, yearA] = a.title.split(' ');
        const [monthB, yearB] = b.title.split(' ');
        const dateA = new Date(yearA, monthNames.indexOf(monthA));
        const dateB = new Date(yearB, monthNames.indexOf(monthB));
        return dateB - dateA;
    });
    setGroupedTransactions(sortedGroups);
  };

  useFocusEffect(
    useCallback(() => {
      fetchTransactions();
    }, [])
  );

  const performDelete = async (id) => {
    try {
      const transRef = doc(db, "transactions", id);
      const transSnap = await getDoc(transRef);
      
      if (transSnap.exists()) {
        const data = transSnap.data();
        if (data.fixedExpenseId && data.monthKey) {
          const expRef = doc(db, "fixedExpenses", data.fixedExpenseId);
          const expSnap = await getDoc(expRef);
          if (expSnap.exists()) {
            const expData = expSnap.data();
            const newPaidData = { ...expData.paidMonthsData };
            delete newPaidData[data.monthKey];
            await updateDoc(expRef, { paidMonthsData: newPaidData });
          }
        }
      }
      await deleteDoc(transRef);
      fetchTransactions();
    } catch (e) { Alert.alert('שגיאה במחיקה'); }
  };

  const handleDelete = (id, description) => {
    if (Platform.OS === 'web') {
      if (window.confirm(`למחוק את התנועה: "${description}"? המאזן וה-V יתעדכנו.`)) {
        performDelete(id);
      }
    } else {
      Alert.alert('מחיקת תנועה', `למחוק את "${description}"? המאזן וה-V יתעדכנו.`, [
        { text: 'ביטול', style: 'cancel' },
        { text: 'מחק', style: 'destructive', onPress: () => performDelete(id) }
      ]);
    }
  };

  const toggleMonth = (title) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setExpandedMonths(prev => ({ ...prev, [title]: !prev[title] }));
  };

  const renderItem = (item) => (
    <View style={styles.transactionCard} key={item.id}>
      <TouchableOpacity onPress={() => handleDelete(item.id, item.description)} style={{padding: 5, zIndex: 10}}>
        <MaterialCommunityIcons name="trash-can-outline" size={24} color="#E53935" />
      </TouchableOpacity>
      
      <View style={styles.leftInfo}>
        <Text style={[styles.amountText, { color: item.type === 'income' ? '#4CAF50' : '#E53935' }]}>
          {item.type === 'income' ? '+' : '-'} ₪{item.amount.toLocaleString()}
        </Text>
        <Text style={styles.dateText}>{new Date(item.createdAt).toLocaleDateString('he-IL')}</Text>
        
        {/* הכפתור החדש לצפייה בחשבונית (מופיע רק אם יש תמונה) */}
        {item.receiptUrl && (
          <TouchableOpacity 
            style={styles.receiptIconBtn} 
            onPress={() => setSelectedImage(item.receiptUrl)}
          >
            <MaterialCommunityIcons name="file-image" size={14} color="#3F51B5" />
            <Text style={styles.receiptBtnText}>חשבונית</Text>
          </TouchableOpacity>
        )}
      </View>
      
      <View style={styles.rightInfo}>
        <Text style={styles.descriptionText}>{item.description}</Text>
        <Text style={styles.timeText}>{new Date(item.createdAt).toLocaleTimeString('he-IL', {hour:'2-digit', minute:'2-digit'})}</Text>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}><MaterialCommunityIcons name="arrow-right" size={28} color="#fff" /></TouchableOpacity>
        <Text style={styles.title}>דו"ח תנועות קופה</Text>
      </View>
      
      <View style={styles.topIconContainer}>
        <View style={styles.iconCircle}><MaterialCommunityIcons name="finance" size={50} color="#607D8B" /></View>
      </View>
      
      {loading ? <ActivityIndicator size="large" color="#fff" /> : 
        <FlatList data={groupedTransactions} keyExtractor={item => item.title} renderItem={({ item }) => {
          const expanded = expandedMonths[item.title];
          return (
            <View style={styles.monthSection}>
              <TouchableOpacity style={styles.monthHeader} onPress={() => toggleMonth(item.title)} activeOpacity={0.7}>
                <MaterialCommunityIcons name={expanded ? "chevron-up" : "chevron-down"} size={24} color="#3F51B5" />
                <View style={styles.monthSummaryRow}>
                   <View style={styles.summaryBox}><Text style={[styles.summaryAmt, {color: '#3F51B5'}]}>₪{(item.totalIncome - item.totalExpense).toLocaleString()}</Text><Text style={styles.summaryLbl}>מאזן</Text></View>
                   <View style={styles.summaryBox}><Text style={[styles.summaryAmt, {color: '#E53935'}]}>₪{item.totalExpense.toLocaleString()}</Text><Text style={styles.summaryLbl}>הוצאות</Text></View>
                   <View style={styles.summaryBox}><Text style={[styles.summaryAmt, {color: '#4CAF50'}]}>₪{item.totalIncome.toLocaleString()}</Text><Text style={styles.summaryLbl}>הכנסות</Text></View>
                </View>
                <Text style={styles.monthTitle}>{item.title}</Text>
              </TouchableOpacity>
              {expanded && <View style={styles.detailsContainer}>{item.data.map(t => renderItem(t))}</View>}
            </View>
          );
        }} contentContainerStyle={{padding: 15, paddingBottom: 50}} />
      }

      {/* מודל להצגת החשבונית על כל המסך */}
      <Modal visible={!!selectedImage} transparent={true} animationType="fade">
        <View style={styles.modalOverlay}>
          <TouchableOpacity style={styles.closeBtn} onPress={() => setSelectedImage(null)}>
            <MaterialCommunityIcons name="close-circle" size={40} color="#fff" />
          </TouchableOpacity>
          <Image source={{ uri: selectedImage }} style={styles.fullImage} resizeMode="contain" />
        </View>
      </Modal>

    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#3F51B5' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', padding: 20, paddingTop: 40 },
  backButton: { position: 'absolute', right: 20, top: 40 },
  title: { fontSize: 24, fontWeight: 'bold', color: '#fff' },
  topIconContainer: { alignItems: 'center', marginBottom: 15 },
  iconCircle: { backgroundColor: '#fff', width: 80, height: 80, borderRadius: 40, justifyContent: 'center', alignItems: 'center', elevation: 5 },
  monthSection: { marginBottom: 12 },
  monthHeader: { backgroundColor: '#fff', borderRadius: 12, padding: 15, flexDirection: 'row', alignItems: 'center', elevation: 3 },
  monthTitle: { fontSize: 16, fontWeight: 'bold', color: '#333', marginLeft: 10, width: 100, textAlign: 'right' },
  monthSummaryRow: { flex: 1, flexDirection: 'row-reverse', justifyContent: 'space-around' },
  summaryBox: { alignItems: 'center' },
  summaryAmt: { fontSize: 12, fontWeight: 'bold' },
  summaryLbl: { fontSize: 9, color: '#999' },
  detailsContainer: { backgroundColor: '#f9f9f9', padding: 10, borderBottomLeftRadius: 12, borderBottomRightRadius: 12 },
  transactionCard: { backgroundColor: '#fff', borderRadius: 8, padding: 12, marginBottom: 8, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderWidth: 1, borderColor: '#eee' },
  leftInfo: { alignItems: 'flex-start' },
  rightInfo: { alignItems: 'flex-end', flex: 1, marginLeft: 10 },
  amountText: { fontSize: 16, fontWeight: 'bold' },
  dateText: { fontSize: 10, color: '#999' },
  descriptionText: { fontSize: 14, color: '#333', textAlign: 'right' },
  timeText: { fontSize: 10, color: '#bbb' },
  receiptIconBtn: { flexDirection: 'row', alignItems: 'center', marginTop: 8, backgroundColor: '#E8EAF6', padding: 4, paddingHorizontal: 8, borderRadius: 5 },
  receiptBtnText: { color: '#3F51B5', fontSize: 11, fontWeight: 'bold', marginLeft: 4 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.9)', justifyContent: 'center', alignItems: 'center' },
  fullImage: { width: width * 0.9, height: height * 0.8 },
  closeBtn: { position: 'absolute', top: 50, right: 20, zIndex: 10 }
});