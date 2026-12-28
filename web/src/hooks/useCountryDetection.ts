
import { useEffect } from "react";
import { useSettingsStore } from "@/stores/settings-store";
import { DEFAULT_COUNTRY, detectCountryFromCloudflare, getCountryFromCookie } from "@/lib/utils/countryUtils";

export function useCountryDetection() {
    const { countryCode, setCountryCode } = useSettingsStore();

    useEffect(() => {
        if (countryCode) return;

        const detectCountry = async () => {
            try {
                const cookieCountry = getCountryFromCookie();
                if (cookieCountry) {
                    setCountryCode(cookieCountry);
                    return;
                }

                const detectedCountry = await detectCountryFromCloudflare();
                setCountryCode(detectedCountry);
            } catch (error) {
                console.error("Failed to detect country:", error);
                setCountryCode(DEFAULT_COUNTRY);
            }
        };

        detectCountry();
    }, [countryCode, setCountryCode]);
}
