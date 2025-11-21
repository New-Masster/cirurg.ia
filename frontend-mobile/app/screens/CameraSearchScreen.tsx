import React, { useState, useRef, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  StatusBar as RNStatusBar,
  Dimensions,
  Alert,
  Image,
  Modal,
  Pressable,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StackScreenProps } from '@react-navigation/stack';
import { CameraView, CameraType, useCameraPermissions } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import axios from 'axios';
import { useAuthStore } from '@/store/authStore';
import API from '@/config/api';
import { ActivityIndicator } from 'react-native';


const { width, height } = Dimensions.get('window');

type RootStackParamList = {
  Home: undefined;
  CameraSearch: undefined;
};

type CameraSearchScreenProps = StackScreenProps<RootStackParamList, 'CameraSearch'>;

const CameraSearchScreen: React.FC<CameraSearchScreenProps> = ({ navigation }) => {
  const [permission, requestPermission] = useCameraPermissions();
  const [facing, setFacing] = useState<CameraType>('back');
  const [flash, setFlash] = useState<'off' | 'on'>('off');
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [uploading, setUploading] = useState<boolean>(false);
  const cameraRef = useRef<CameraView>(null);
  const [cameraReady, setCameraReady] = useState<boolean>(false);
  const token = useAuthStore((s) => s.token);
  // Modal for showing successful inference result
  const [resultModalVisible, setResultModalVisible] = useState<boolean>(false);
  const [resultData, setResultData] = useState<any | null>(null);

  const takePicture = async () => {
    if (!cameraReady) {
      Alert.alert('Atenção', 'A câmera ainda não está pronta. Aguarde alguns instantes.');
      return;
    }

    if (cameraRef.current) {
      try {
        const photo = await cameraRef.current.takePictureAsync({
          quality: 0.8,
          base64: false,
        });
        if (photo) {
          setImageUri(photo.uri);
          console.log('Foto capturada:', photo.uri);
          // Aqui você pode processar a imagem ou enviar para API
        }
      } catch (error) {
        console.error('Erro ao capturar foto:', error);
        Alert.alert('Erro', 'Não foi possível capturar a foto');
      }
    }
  };

  const pickImageFromGallery = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      
      if (status !== 'granted') {
        Alert.alert(
          'Permissão necessária',
          'Precisamos de permissão para acessar sua galeria de fotos.'
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
  // Use array of media types to avoid deprecation warning from expo-image-picker
  mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        setImageUri(result.assets[0].uri);
        console.log('Imagem selecionada:', result.assets[0].uri);
        // Aqui você pode processar a imagem ou enviar para API
      }
    } catch (error) {
      console.error('Erro ao selecionar imagem:', error);
      Alert.alert('Erro', 'Não foi possível selecionar a imagem');
    }
  };

  const retakePicture = () => {
    setImageUri(null);
  };

  const processImage = async () => {
    if (!imageUri) return;

    try {
      setUploading(true);

  // API_URL centralizado importado de src/config/api.ts
      const uriParts = imageUri.split('/');
      const name = uriParts[uriParts.length - 1] || 'photo.jpg';
      const fileType = name.split('.').pop()?.toLowerCase() || 'jpg';
      const mimeType = fileType === 'png' ? 'image/png' : 'image/jpeg';

      const form = new FormData();
      // react-native / Expo expects file object with uri, name and type
      // @ts-ignore
      form.append('file', { uri: imageUri, name, type: mimeType });

      const headers: any = {};
      if (token) headers['Authorization'] = `Bearer ${token}`;

      // Use fetch instead of axios for React Native multipart uploads
  const resp = await fetch(`${API}/infer`, {
        method: 'POST',
        headers,
        body: form,
      });

      if (!resp.ok) {
        const text = await resp.text();
        throw new Error(`Server responded ${resp.status}: ${text}`);
      }

      const data = await resp.json();
      // data expected: { best_label, best_confidence, predictions, raw }
      const best = data?.best_label;
      const confNum = typeof data?.best_confidence === 'number' ? data.best_confidence : null; // 0..1
      const conf = confNum !== null ? (confNum * 100).toFixed(1) + '%' : 'N/A';

      // Observação: salvamos o histórico apenas se a confiança mínima for atingida.

      // Se não foi identificado ou confiança abaixo de 70%, navega para InstrumentNotFound
      const MIN_CONF = 0.7;
      if (!best || confNum === null || confNum < MIN_CONF) {
        // garante que o estado de uploading seja limpo antes de navegar
        setUploading(false);
        navigation.navigate('InstrumentNotFound', { imageUri });
        return;
      }

      // Somente salva scans com confiança mínima
      try {
        if (token) {
          const savePayload = {
            photo: imageUri,
            was_detected: !!best,
            statistics: data,
            photo_taken_at: new Date().toISOString(),
          };

          const saveResp = await fetch(`${API}/scans/`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify(savePayload),
          });

          if (!saveResp.ok) {
            const txt = await saveResp.text();
            console.warn('Falha ao salvar scan:', saveResp.status, txt);
          } else {
            console.log('Scan salvo com sucesso');
          }
        }
      } catch (e) {
        console.warn('Erro ao tentar salvar histórico do scan:', e);
      }

      // Show result modal instead of system alert
      const classId = data?.class_id ?? data?.best_class_id ?? null;
      setResultData({
        best_label: best,
        best_confidence: confNum,
        class_id: classId,
        statistics: data,
        imageUri,
      });
      setResultModalVisible(true);
    } catch (error: any) {
      console.error('Erro ao enviar imagem para inferência:', error);
      const message = error?.message || 'Falha ao comunicar com o servidor.';
      Alert.alert('Erro', String(message));
    } finally {
      setUploading(false);
    }
  };

  const toggleCameraFacing = () => {
    setFacing(current => (current === 'back' ? 'front' : 'back'));
  };

  const toggleFlash = () => {
    setFlash(current => (current === 'off' ? 'on' : 'off'));
  };

  useEffect(() => {
    // Se a permissão ainda não foi solicitada, faça a solicitação inicial
    if (permission && !permission.granted) {
      // Não forçamos aqui, deixamos o fluxo de UI solicitar quando o usuário clicar
    }
  }, [permission]);

  if (!permission) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.centerContainer}>
          <Text style={styles.permissionText}>Solicitando permissão da câmera...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!permission.granted) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.centerContainer}>
          <Text style={styles.permissionText}>
            Precisamos de permissão para usar a câmera
          </Text>
          <TouchableOpacity style={styles.permissionButton} onPress={requestPermission}>
            <Text style={styles.permissionButtonText}>Conceder Permissão</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
            <Text style={styles.backButtonText}>Voltar</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  if (imageUri) {
    return (
      <SafeAreaView style={styles.container}>
        <RNStatusBar barStyle="light-content" backgroundColor="rgb(30, 30, 30)" translucent={false} />
        
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backIconButtonAbsolute}>
            <Ionicons name="arrow-back" size={24} color="white" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Pesquisar por imagem</Text>
          <View style={styles.headerActionsRow}>
            <TouchableOpacity style={styles.nativeButton} onPress={toggleFlash}>
              <Ionicons name={flash === 'off' ? 'flash-off' : 'flash'} size={20} color="white" />
            </TouchableOpacity>
            <TouchableOpacity style={styles.nativeButton} onPress={toggleCameraFacing}>
              <MaterialIcons name="flip-camera-ios" size={20} color="white" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Preview da imagem capturada */}
        <View style={styles.imagePreviewContainer}>
          <Image source={{ uri: imageUri }} style={styles.imagePreview} />
        </View>

        {/* Resultado da análise (modal) */}
        <Modal
          visible={resultModalVisible}
          transparent
          animationType="slide"
          onRequestClose={() => setResultModalVisible(false)}
        >
          <Pressable style={styles.modalOverlay} onPress={() => setResultModalVisible(false)}>
            <View />
          </Pressable>
          <View style={styles.modalContainer}>
            <Text style={styles.modalTitle}>Resultado da Análise</Text>
            <Text style={styles.modalLabel}>Instrumento</Text>
            <Text style={styles.modalText}>{resultData?.best_label ?? '—'}</Text>
            <Text style={[styles.modalLabel, { marginTop: 12 }]}>Confiança</Text>
            <Text style={styles.modalText}>{typeof resultData?.best_confidence === 'number' ? (resultData.best_confidence * 100).toFixed(1) + '%' : 'N/A'}</Text>
            {resultData?.imageUri ? (
              <Image source={{ uri: resultData.imageUri }} style={styles.modalImage} />
            ) : null}

            <View style={styles.modalButtonsRow}>
              <TouchableOpacity
                style={[styles.modalButton, styles.modalButtonSecondary]}
                onPress={() => {
                  setResultModalVisible(false);
                  setResultData(null);
                  retakePicture();
                }}
              >
                <Text style={styles.modalButtonText}>Nova análise</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.modalButton, styles.modalButtonPrimary]}
                onPress={() => {
                  // Navigate to details screen. Pass RB id as `id` and also name so details can show immediately.
                  const classId = resultData?.class_id ?? null;
                  setResultModalVisible(false);
                  navigation.navigate('InstrumentDetail', {
                    id: classId ?? undefined,
                    name: resultData?.best_label ?? undefined,
                    photo: resultData?.imageUri ?? undefined,
                    rb_id: classId ?? undefined,
                  } as any);
                }}
              >
                <Text style={[styles.modalButtonText, { color: 'white' }]}>Mais detalhes</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>

        {/* Botões de ação */}
        <View style={styles.actionButtonsContainer}>
          <TouchableOpacity style={styles.retakeButton} onPress={retakePicture}>
            <Text style={styles.retakeButtonText}>Tentar Novamente</Text>
          </TouchableOpacity>
          
          <TouchableOpacity style={styles.processButton} onPress={processImage} disabled={uploading}>
            {uploading ? (
              <ActivityIndicator color="white" />
            ) : (
              <Text style={styles.processButtonText}>Analisar Imagem</Text>
            )}
          </TouchableOpacity>
        </View>

        {/* Home indicator */}
        <View style={styles.homeIndicator} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <RNStatusBar barStyle="light-content" backgroundColor="rgb(30, 30, 30)" translucent={false} />
      
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backIconButtonAbsolute}>
          <Ionicons name="arrow-back" size={24} color="white" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Pesquisar por imagem</Text>
        <View style={styles.headerActionsRow}>
          <TouchableOpacity style={styles.nativeButton} onPress={toggleFlash}>
            <Ionicons name={flash === 'off' ? 'flash-off' : 'flash'} size={20} color="white" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.nativeButton} onPress={toggleCameraFacing}>
            <MaterialIcons name="flip-camera-ios" size={20} color="white" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Header actions: native flash + flip buttons */}

      {/* Camera View */}
      <View style={styles.cameraContainer}>
        <CameraView
          ref={cameraRef}
          style={styles.camera}
          facing={facing}
          flash={flash}
          onCameraReady={() => setCameraReady(true)}
        />
        
  {/* Overlay com controles */}
  <View style={styles.cameraOverlay} />

        {/* Central rounded-corner frame */}
        <View style={styles.centerFrameContainer} pointerEvents="none">
          <View style={[styles.corner, styles.topLeft]} />
          <View style={[styles.corner, styles.topRight]} />
          <View style={[styles.corner, styles.bottomLeft]} />
          <View style={[styles.corner, styles.bottomRight]} />
        </View>

        {/* Controles inferiores baseados no design */}
        <View style={styles.bottomControls}>
          {/* Botão de galeria (posicionado à esquerda do capture, absolute) */}
          <TouchableOpacity style={[styles.galleryButton, styles.galleryAbsolute]} onPress={pickImageFromGallery}>
            <Ionicons name="images" size={18} color="#2B2B2B" />
          </TouchableOpacity>

          {/* Botão de captura (central, posicionado no centro da tela) */}
          <View style={[styles.captureButtonContainer, styles.captureAbsolute]}>
            <TouchableOpacity 
              style={[styles.captureButton, !cameraReady && { opacity: 0.6 }]} 
              onPress={takePicture}
              disabled={!cameraReady}
            >
              {/* Outer ellipse: bg rgb(217,217,217) with 1px white border */}
              <View style={styles.captureOuterRing}>
                {/* Inner ellipse: 71x71, border 2px white, transparent center */}
                <View style={styles.captureInnerRing}>
                  <Ionicons name="search" size={22} color="#4A5055" />
                </View>
              </View>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* Home indicator */}
      <View style={styles.homeIndicator} />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'rgb(30, 30, 30)',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  permissionText: {
    fontSize: 16,
    color: 'white',
    textAlign: 'center',
    fontFamily: 'Poppins',
    marginBottom: 20,
  },
  permissionButton: {
    backgroundColor: 'rgb(95, 189, 255)',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 8,
    marginBottom: 10,
  },
  permissionButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
    fontFamily: 'Poppins',
  },
  backButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 8,
  },
  backButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
    fontFamily: 'Poppins',
  },
  header: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingVertical: 20,
    backgroundColor: 'rgb(30, 30, 30)',
  },
  backIconButton: {
    padding: 8,
  },
  backIconButtonAbsolute: {
    position: 'absolute',
    left: 16,
    top: 18,
    padding: 8,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: 'white',
    fontFamily: 'Poppins',
  },
  placeholder: {
    width: 40,
  },
  headerActionsRow: {
    flexDirection: 'row',
    marginTop: 12,
    gap: 12,
    alignItems: 'center',
  },
  cameraContainer: {
    flex: 1,
    position: 'relative',
  },
  camera: {
    flex: 1,
  },
  cameraOverlay: {
    position: 'absolute',
    top: 20,
    left: 20,
    right: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  flashButton: {
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    borderRadius: 25,
    padding: 12,
  },
  flipButton: {
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    borderRadius: 25,
    padding: 12,
  },
  bottomControls: {
    position: 'absolute',
    bottom: 48,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 16,
    gap: 18,
  },
  galleryButton: {
    backgroundColor: 'white',
    borderRadius: 22,
    padding: 10,
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  captureButtonContainer: {
    padding: 8,
  },
  captureButton: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'transparent',
    justifyContent: 'center',
    alignItems: 'center',
  },
  captureOuterRing: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 1,
    borderColor: 'white',
    backgroundColor: 'rgb(217,217,217)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  captureInnerRing: {
    width: 71,
    height: 71,
    borderRadius: 35.5,
    borderWidth: 2,
    borderColor: 'white',
    backgroundColor: 'transparent',
    justifyContent: 'center',
    alignItems: 'center',
  },
  symmetrySpace: {
    width: 24,
    height: 24,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  nativeButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.08)',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
  },
  centerFrameContainer: {
    position: 'absolute',
    top: '28%',
    left: (width - 300) / 2,
    width: 300,
    height: 300,
    justifyContent: 'center',
    alignItems: 'center',
  },
  corner: {
    position: 'absolute',
    width: 72,
    height: 72,
    borderColor: 'rgba(255,255,255,0.5)',
  },
  topLeft: {
    top: 0,
    left: 0,
    borderTopWidth: 3,
    borderLeftWidth: 3,
    borderTopLeftRadius: 12,
  },
  topRight: {
    top: 0,
    right: 0,
    borderTopWidth: 3,
    borderRightWidth: 3,
    borderTopRightRadius: 12,
  },
  bottomLeft: {
    bottom: 0,
    left: 0,
    borderBottomWidth: 3,
    borderLeftWidth: 3,
    borderBottomLeftRadius: 12,
  },
  bottomRight: {
    bottom: 0,
    right: 0,
    borderBottomWidth: 3,
    borderRightWidth: 3,
    borderBottomRightRadius: 12,
  },
  captureOuterThin: {
    position: 'absolute',
    width: 84,
    height: 84,
    borderRadius: 42,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.9)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  captureAbsolute: {
    position: 'absolute',
    left: (width - 68) / 2,
  },
  galleryAbsolute: {
    position: 'absolute',
    left: (width - 68) / 2 - 12 - 44,
  },
  homeIndicator: {
    width: 134,
    height: 4,
    backgroundColor: 'rgba(0,0,0,0.6)',
    borderRadius: 100,
    alignSelf: 'center',
    marginBottom: 8,
  },
  // Estilos para preview da imagem
  imagePreviewContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  imagePreview: {
    width: width - 40,
    height: height * 0.6,
    borderRadius: 12,
    resizeMode: 'cover',
  },
  actionButtonsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingHorizontal: 40,
    paddingVertical: 30,
    gap: 20,
  },
  retakeButton: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  retakeButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
    fontFamily: 'Poppins',
  },
  processButton: {
    flex: 1,
    backgroundColor: 'rgb(95, 189, 255)',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  processButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
    fontFamily: 'Poppins',
  },
  // Modal styles for inference result
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  modalContainer: {
    position: 'absolute',
    left: 24,
    right: 24,
    top: '25%',
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 18,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 10,
  },
  modalTitle: { fontSize: 18, fontWeight: '700', color: 'rgb(34,34,34)', marginBottom: 6 },
  modalLabel: { fontSize: 12, color: 'rgb(100,100,100)', fontWeight: '600' },
  modalText: { fontSize: 16, color: 'rgb(34,34,34)', marginTop: 4, textAlign: 'center' },
  modalImage: { width: 180, height: 120, borderRadius: 8, marginTop: 12, resizeMode: 'cover' },
  modalButtonsRow: { flexDirection: 'row', marginTop: 16, gap: 12 },
  modalButton: { paddingVertical: 12, paddingHorizontal: 16, borderRadius: 10, minWidth: 120, alignItems: 'center' },
  modalButtonPrimary: { backgroundColor: 'rgb(95,189,255)' },
  modalButtonSecondary: { backgroundColor: 'rgba(0,0,0,0.06)' },
  modalButtonText: { color: 'rgb(34,34,34)', fontWeight: '700' },
});

export default CameraSearchScreen;