import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

export const Marker = (props: any) => null;
export const Polyline = (props: any) => null;
export const PROVIDER_GOOGLE = 'google';
export const PROVIDER_DEFAULT = 'default';

const MapView = React.forwardRef((props: any, ref: any) => {
    return (
        <View style={[props.style, styles.container]}>
            <Text style={styles.text}>지도는 모바일 앱에서만 지원됩니다.</Text>
            {/* Render children but Marker/Polyline will be null */}
            {props.children}
        </View>
    );
});

const styles = StyleSheet.create({
    container: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#F3F4F6',
    },
    text: {
        color: '#6B7280',
        fontSize: 16,
    },
});

export default MapView;
