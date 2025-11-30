import React, { useState } from 'react';
import { View, Text, Modal, TouchableOpacity, StyleSheet, Share } from 'react-native';
import { X, Share2, Copy } from 'lucide-react-native';

interface ExcuseGeneratorProps {
    visible: boolean;
    onClose: () => void;
    delayMinutes: number;
    stationName?: string;
    congestionLevel?: number;
}

export const ExcuseGenerator: React.FC<ExcuseGeneratorProps> = ({
    visible,
    onClose,
    delayMinutes,
    stationName = '신도림역',
    congestionLevel = 140,
}) => {
    const excuses = [
        `[PACE 분석 리포트]\n현재 ${stationName}의 혼잡도가 ${congestionLevel}%에 달하여, 물리적으로 ${delayMinutes}분의 지연이 발생했습니다. 이는 도시 공학적 불가항력입니다.`,
        `[지각 사유서]\n제 다리는 ${delayMinutes}분 일찍 도착하려 했으나, ${stationName}의 인파가 저를 놓아주지 않았습니다. PACE가 증명합니다.`,
        `[과학적 핑계]\nPACE 알고리즘 분석 결과, 오늘 ${stationName}의 엔트로피 증가로 인해 ${delayMinutes}분의 시공간 왜곡이 발생했습니다.`,
    ];

    const [selectedExcuse, setSelectedExcuse] = useState(excuses[0]);

    const handleShare = async () => {
        try {
            await Share.share({
                message: selectedExcuse,
            });
        } catch (error) {
            console.error(error);
        }
    };

    return (
        <Modal visible={visible} transparent animationType="slide">
            <View style={styles.overlay}>
                <View style={styles.container}>
                    <View style={styles.header}>
                        <Text style={styles.title}>지각 핑계 생성기 😅</Text>
                        <TouchableOpacity onPress={onClose}>
                            <X color="#000" size={24} />
                        </TouchableOpacity>
                    </View>

                    <View style={styles.content}>
                        <Text style={styles.subtitle}>가장 그럴듯한 핑계를 골라보세요</Text>

                        {excuses.map((excuse, index) => (
                            <TouchableOpacity
                                key={index}
                                style={[
                                    styles.excuseCard,
                                    selectedExcuse === excuse && styles.selectedCard,
                                ]}
                                onPress={() => setSelectedExcuse(excuse)}
                            >
                                <Text style={styles.excuseText}>{excuse}</Text>
                            </TouchableOpacity>
                        ))}
                    </View>

                    <TouchableOpacity style={styles.shareButton} onPress={handleShare}>
                        <Share2 color="#fff" size={20} style={{ marginRight: 8 }} />
                        <Text style={styles.shareButtonText}>공유해서 위기 모면하기</Text>
                    </TouchableOpacity>
                </View>
            </View>
        </Modal>
    );
};

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'flex-end',
    },
    container: {
        backgroundColor: '#fff',
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
        padding: 20,
        minHeight: 400,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 20,
    },
    title: {
        fontSize: 20,
        fontWeight: 'bold',
    },
    subtitle: {
        fontSize: 14,
        color: '#666',
        marginBottom: 15,
    },
    content: {
        marginBottom: 20,
    },
    excuseCard: {
        padding: 15,
        borderRadius: 12,
        backgroundColor: '#f5f5f5',
        marginBottom: 10,
        borderWidth: 1,
        borderColor: 'transparent',
    },
    selectedCard: {
        borderColor: '#007AFF',
        backgroundColor: '#eef6ff',
    },
    excuseText: {
        fontSize: 14,
        lineHeight: 20,
        color: '#333',
    },
    shareButton: {
        backgroundColor: '#007AFF',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
        borderRadius: 12,
    },
    shareButtonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '600',
    },
});
