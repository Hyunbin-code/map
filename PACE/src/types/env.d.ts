declare global {
    namespace NodeJS {
        interface ProcessEnv {
            EXPO_PUBLIC_ODSAY_API_KEY: string;
            EXPO_PUBLIC_OPENWEATHER_API_KEY: string;

        }
    }
}

export { };
