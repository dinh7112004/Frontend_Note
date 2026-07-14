import React, { createContext, useState, useEffect, useContext } from 'react';
import { Alert } from 'react-native';
import api, { isAuthTokenError } from '../services/api';
import * as SecureStore from 'expo-secure-store';
import { useLanguage } from './LanguageContext';

export interface Person {
  id: string;
  name: string;
  amount: string;
  address: string;
  relationship: string;
  phoneNumber?: string;
  notes?: string;
  createdAt?: string;
}

export interface Book {
  id: string;
  type: 'receive' | 'send';
  categoryId: string; // wedding, funeral, etc.
  name: string;
  date: string;
  location: string;
  notes: string;
  pinned: boolean;
  people: Person[];
}

interface BookContextType {
  books: Book[];
  addBook: (book: Omit<Book, 'id' | 'people' | 'pinned'>) => Promise<Book>;
  addPersonToBook: (bookId: string, person: Omit<Person, 'id' | 'createdAt'>) => Promise<void>;
  addPeopleBulkToBook: (bookId: string, people: Omit<Person, 'id' | 'createdAt'>[]) => Promise<void>;
  updatePerson: (personId: string, bookId: string, data: Partial<Person>) => Promise<void>;
  deletePerson: (personId: string, bookId: string) => Promise<void>;
  togglePinBook: (bookId: string) => Promise<void>;
  updateBook: (bookId: string, data: { name: string; date: string; location?: string; notes?: string }) => Promise<Book>;
  deleteBook: (bookId: string) => Promise<void>;
  restoreBook: (bookId: string) => Promise<void>;
  deleteBookPermanent: (bookId: string) => Promise<void>;
  emptyTrash: () => Promise<void>;
  loading: boolean;
  refreshBooks: () => Promise<void>;
  isPremium: boolean;
  setIsPremium: (val: boolean) => void;
  premiumPlan: string | null;
  setPremiumPlan: (val: string | null) => void;
  isTrialExpired: boolean;
  setIsTrialExpired: (val: boolean) => void;
}

const BookContext = createContext<BookContextType | null>(null);

const getApiErrorMessage = (error: any, fallback: string) => {
  return error?.response?.data?.message || error?.response?.data?.error || error?.message || fallback;
};

const isExpectedApiError = (error: any) => {
  return error?.response?.data?.code === 'FREE_LIMIT_REACHED';
};

const throwApiError = (error: any, fallback: string): never => {
  if (!isExpectedApiError(error)) {
    console.error(fallback, error);
  }

  throw new Error(getApiErrorMessage(error, fallback));
};

export const BookProvider = ({ children }: { children: React.ReactNode }) => {
  const [books, setBooks] = useState<Book[]>([]);
  const [loading, setLoading] = useState(true);
  const [isPremium, setIsPremium] = useState<boolean>(false);
  const [premiumPlan, setPremiumPlan] = useState<string | null>(null);
  const [isTrialExpired, setIsTrialExpired] = useState<boolean>(false);
  const { t } = useLanguage();

  useEffect(() => {
    const loadPremiumStatus = async () => {
      try {
        const savedPremium = await SecureStore.getItemAsync('app_user_is_premium');
        setIsPremium(savedPremium === 'true');
        
        const savedPlan = await SecureStore.getItemAsync('app_user_premium_plan');
        setPremiumPlan(savedPlan);
      } catch (err) {
        console.log('Chưa lấy được trạng thái premium từ bộ nhớ cục bộ');
      }
    };
    loadPremiumStatus();
  }, []);

  useEffect(() => {
    const checkTrialPeriod = async () => {
      try {
        let firstLaunch = await SecureStore.getItemAsync('app_first_launch_date');
        if (!firstLaunch) {
          // Lần đầu mở app -> Lưu ngày hiện tại
          firstLaunch = new Date().toISOString();
          await SecureStore.setItemAsync('app_first_launch_date', firstLaunch);
        }
        
        const firstLaunchDate = new Date(firstLaunch);
        const currentDate = new Date();
        const timeDiff = currentDate.getTime() - firstLaunchDate.getTime();
        const daysDiff = timeDiff / (1000 * 3600 * 24);
        
        // Kiểm tra xem đã quá 3 ngày chưa (đặt thành >= 3)
        if (daysDiff >= 3) {
          setIsTrialExpired(true);
        } else {
          setIsTrialExpired(false);
        }
      } catch (e) {
        console.log('Lỗi tính toán thời hạn dùng thử:', e);
      }
    };
    
    checkTrialPeriod();
  }, [isPremium]);

  const formatBook = (b: any): Book => ({
    id: b.id.toString(),
    type: b.type as 'receive' | 'send',
    categoryId: b.categoryId,
    name: b.name,
    date: b.date,
    location: b.location || '',
    notes: b.notes || '',
    pinned: !!b.pinned,
    people: b.people ? b.people.map((p: any) => ({
      id: p.id.toString(),
      name: p.name,
      amount: p.amount,
      address: p.address || '',
      relationship: p.relationship || '',
      phoneNumber: p.phoneNumber || '',
      notes: p.notes || '',
      createdAt: p.createdAt || '',
    })) : [],
  });

  const refreshBooks = async () => {
    try {
      // Tự động gộp dữ liệu guest cũ nếu có token hợp lệ
      try {
        const token = await SecureStore.getItemAsync('user_token');
        if (token) {
          await api.post('/api/auth/merge');
          
          // Lấy thông tin user hiện tại để cập nhật trạng thái premium và gói cước
          try {
            const userRes = await api.get('/api/auth/me');
            const premiumStatus = !!userRes.data.user?.isPremium;
            const activePlan = userRes.data.user?.premiumPlan || null;
            
            setIsPremium(premiumStatus);
            setPremiumPlan(activePlan);
            
            await SecureStore.setItemAsync('app_user_is_premium', premiumStatus ? 'true' : 'false');
            if (activePlan) {
              await SecureStore.setItemAsync('app_user_premium_plan', activePlan);
            } else {
              await SecureStore.deleteItemAsync('app_user_premium_plan');
            }
          } catch (profileError) {
            if (isAuthTokenError(profileError)) {
              Alert.alert(t('loginRequiredAgainTitle'), t('loginExpiredDesc'));
              return;
            }
            console.log('Không lấy được profile từ API, có thể đang ngoại tuyến');
          }
        } else {
          setIsPremium(false);
          setPremiumPlan(null);
          await SecureStore.setItemAsync('app_user_is_premium', 'false');
          await SecureStore.deleteItemAsync('app_user_premium_plan');
        }
      } catch (mergeError) {
        if (isAuthTokenError(mergeError)) {
          setIsPremium(false);
          setPremiumPlan(null);
          Alert.alert(t('loginRequiredAgainTitle'), t('loginExpiredDesc'));
          return;
        }
        console.log('Không có dữ liệu guest để merge hoặc đã merge rồi');
      }

      const response = await api.get('/api/books');
      const formatted = response.data.map((b: any) => formatBook(b));
      setBooks(formatted);
    } catch (error) {
      console.error('Lỗi khi tải danh sách sổ từ API:', error);
    } finally {
      setLoading(false);
    }
  };

  // Load books from API on mount
  useEffect(() => {
    refreshBooks();
  }, []);

  const addBook = async (newBookData: Omit<Book, 'id' | 'people' | 'pinned'>): Promise<Book> => {
    try {
      const response = await api.post('/api/books', newBookData);
      const createdBook = formatBook(response.data);
      setBooks((prevBooks) => [createdBook, ...prevBooks]);
      return createdBook;
    } catch (error) {
      return throwApiError(error, 'Không thể tạo sổ mới. Vui lòng thử lại.');
    }
  };

  const addPersonToBook = async (bookId: string, newPersonData: Omit<Person, 'id' | 'createdAt'>): Promise<void> => {
    try {
      const response = await api.post(`/api/books/${bookId}/people`, newPersonData);
      const createdPerson: Person = {
        id: response.data.id.toString(),
        name: response.data.name,
        amount: response.data.amount,
        address: response.data.address || '',
        relationship: response.data.relationship || '',
        phoneNumber: response.data.phoneNumber || '',
        notes: response.data.notes || '',
        createdAt: response.data.createdAt || '',
      };

      setBooks((prevBooks) =>
        prevBooks.map((book) => {
          if (book.id === bookId) {
            return {
              ...book,
              people: [...book.people, createdPerson],
            };
          }
          return book;
        })
      );
    } catch (error) {
      return throwApiError(error, 'Không thể thêm người vào sổ. Vui lòng thử lại.');
    }
  };

  const addPeopleBulkToBook = async (bookId: string, people: Omit<Person, 'id' | 'createdAt'>[]): Promise<void> => {
    try {
      await api.post(`/api/books/${bookId}/people/bulk`, { people });
      await refreshBooks();
    } catch (error) {
      return throwApiError(error, 'Không thể lưu danh sách. Vui lòng thử lại.');
    }
  };

  const updatePerson = async (
    personId: string,
    bookId: string,
    newPersonData: Partial<Person>
  ): Promise<void> => {
    try {
      const response = await api.put(`/api/books/people/${personId}`, newPersonData);
      const updatedPerson: Person = {
        id: response.data.id.toString(),
        name: response.data.name,
        amount: response.data.amount,
        address: response.data.address || '',
        relationship: response.data.relationship || '',
        phoneNumber: response.data.phoneNumber || '',
        notes: response.data.notes || '',
        createdAt: response.data.createdAt || '',
      };

      setBooks((prevBooks) =>
        prevBooks.map((book) => {
          if (book.id === bookId) {
            return {
              ...book,
              people: book.people.map((p) => (p.id === personId ? updatedPerson : p)),
            };
          }
          return book;
        })
      );
    } catch (error) {
      console.error('Lỗi khi cập nhật người gửi qua API:', error);
      throw error;
    }
  };

  const deletePerson = async (personId: string, bookId: string): Promise<void> => {
    try {
      await api.delete(`/api/books/people/${personId}`);
      setBooks((prevBooks) =>
        prevBooks.map((book) => {
          if (book.id === bookId) {
            return {
              ...book,
              people: book.people.filter((p) => p.id !== personId),
            };
          }
          return book;
        })
      );
    } catch (error) {
      console.error('Lỗi khi xóa người gửi qua API:', error);
      throw error;
    }
  };

  const togglePinBook = async (bookId: string): Promise<void> => {
    try {
      const response = await api.patch(`/api/books/${bookId}/pin`);
      const updatedBook = formatBook(response.data);
      setBooks((prevBooks) => {
        const list = prevBooks.map((b) => (b.id === bookId ? updatedBook : b));
        return list.sort((a, b) => {
          const pinA = a.pinned ? 1 : 0;
          const pinB = b.pinned ? 1 : 0;
          if (pinA !== pinB) return pinB - pinA;
          return parseInt(b.id) - parseInt(a.id);
        });
      });
    } catch (error) {
      console.error('Lỗi khi ghim/bỏ ghim sổ qua API:', error);
      throw error;
    }
  };

  const updateBook = async (
    bookId: string,
    newBookData: { name: string; date: string; location?: string; notes?: string }
  ): Promise<Book> => {
    try {
      const response = await api.put(`/api/books/${bookId}`, newBookData);
      const updatedBook = formatBook(response.data);
      setBooks((prevBooks) => prevBooks.map((b) => (b.id === bookId ? updatedBook : b)));
      return updatedBook;
    } catch (error) {
      console.error('Lỗi khi cập nhật sổ qua API:', error);
      throw error;
    }
  };

  const deleteBook = async (bookId: string): Promise<void> => {
    try {
      await api.delete(`/api/books/${bookId}`);
      setBooks((prevBooks) => prevBooks.filter((b) => b.id !== bookId));
    } catch (error) {
      console.error('Lỗi khi xóa sổ qua API:', error);
      throw error;
    }
  };

  const restoreBook = async (bookId: string): Promise<void> => {
    try {
      await api.post(`/api/books/${bookId}/restore`);
      await refreshBooks();
    } catch (error) {
      console.error('Lỗi khi khôi phục sổ:', error);
      throw error;
    }
  };

  const deleteBookPermanent = async (bookId: string): Promise<void> => {
    try {
      await api.delete(`/api/books/${bookId}/permanent`);
    } catch (error) {
      console.error('Lỗi khi xóa vĩnh viễn sổ:', error);
      throw error;
    }
  };

  const emptyTrash = async (): Promise<void> => {
    try {
      await api.delete('/api/books/trash/empty');
    } catch (error) {
      console.error('Lỗi khi dọn sạch thùng rác:', error);
      throw error;
    }
  };

  return (
    <BookContext.Provider value={{ books, addBook, addPersonToBook, addPeopleBulkToBook, updatePerson, deletePerson, togglePinBook, updateBook, deleteBook, restoreBook, deleteBookPermanent, emptyTrash, loading, refreshBooks, isPremium, setIsPremium, premiumPlan, setPremiumPlan, isTrialExpired, setIsTrialExpired }}>
      {children}
    </BookContext.Provider>
  );
};

export const useBooks = () => {
  const context = useContext(BookContext);
  if (!context) {
    throw new Error('useBooks phải được sử dụng bên trong BookProvider');
  }
  return context;
};
