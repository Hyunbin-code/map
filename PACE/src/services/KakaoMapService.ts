import axios from 'axios';

const KAKAO_REST_API_KEY = process.env.EXPO_PUBLIC_KAKAO_REST_API_KEY || '';
const BASE_URL = 'https://dapi.kakao.com/v2/local';

export interface KakaoPlace {
    id: string;
    place_name: string;
    category_name: string;
    category_group_code: string;
    category_group_name: string;
    phone: string;
    address_name: string;
    road_address_name: string;
    x: string; // longitude
    y: string; // latitude
    place_url: string;
    distance: string;
}

class KakaoMapService {
    private readonly headers = {
        Authorization: `KakaoAK ${KAKAO_REST_API_KEY}`,
    };

    /**
     * Keyword Search
     */
    async searchKeyword(query: string, x?: number, y?: number, radius?: number): Promise<KakaoPlace[]> {
        try {
            const params: any = {
                query,
                size: 15,
            };

            if (x && y) {
                params.x = x.toString();
                params.y = y.toString();
                if (radius) params.radius = radius;
                params.sort = 'distance';
            }

            const response = await axios.get(`${BASE_URL}/search/keyword.json`, {
                headers: this.headers,
                params,
            });

            return response.data.documents;
        } catch (error) {
            console.error('[KakaoMap] Search Error:', error);
            return [];
        }
    }

    /**
     * Address Search
     */
    async searchAddress(query: string): Promise<any[]> {
        try {
            const response = await axios.get(`${BASE_URL}/search/address.json`, {
                headers: this.headers,
                params: { query },
            });
            return response.data.documents;
        } catch (error) {
            console.error('[KakaoMap] Address Search Error:', error);
            return [];
        }
    }

    /**
     * Reverse Geocoding (Coord to Address)
     */
    async coordToAddress(x: number, y: number): Promise<string> {
        try {
            const response = await axios.get(`${BASE_URL}/geo/coord2address.json`, {
                headers: this.headers,
                params: { x, y },
            });

            const documents = response.data.documents;
            if (documents && documents.length > 0) {
                const address = documents[0].road_address
                    ? documents[0].road_address.address_name
                    : documents[0].address.address_name;
                return address;
            }
            return '';
        } catch (error) {
            console.error('[KakaoMap] Reverse Geo Error:', error);
            return '';
        }
    }
}

export default new KakaoMapService();
