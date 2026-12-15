export type LanguageCode = "en" | "ta" | "hi" | "ml";

export const LANGUAGE_OPTIONS: {
  code: LanguageCode;
  nativeLabel: string;
  fullLabel: string;
}[] = [
  { code: "en", nativeLabel: "English", fullLabel: "English" },
  { code: "ta", nativeLabel: "தமிழ்", fullLabel: "தமிழ் (Tamil)" },
  { code: "hi", nativeLabel: "हिन्दी", fullLabel: "हिन्दी (Hindi)" },
  { code: "ml", nativeLabel: "മലയാളം", fullLabel: "മലയാളം (Malayalam)" },
];

type TranslationDict = {
  dashboard: string;
  assetModules: string;
  searchPlaceholder: string;
  currentCompany: string;
  profile: string;
  settings: string;
  logout: string;
  allModules: string;
  backToDashboard: string;
  capitalizationOverview: string;
  maintenanceOverview: string;
  assetSummary: string;
  loginSubtitle: string;
  signIn: string;
  rememberMe: string;
  forgotPassword: string;
};

const DICTIONARIES: Record<LanguageCode, TranslationDict> = {
  en: {
    dashboard: "Dashboard",
    assetModules: "Asset Modules (16)",
    searchPlaceholder: "Search menus, tables, features...",
    currentCompany: "Current Company",
    profile: "Profile",
    settings: "Settings",
    logout: "Logout",
    allModules: "All Modules (16)",
    backToDashboard: "Back to Dashboard",
    capitalizationOverview: "Capitalization Overview",
    maintenanceOverview: "Maintenance Overview",
    assetSummary: "Asset Summary",
    loginSubtitle: "Login to Your Account",
    signIn: "Sign In",
    rememberMe: "Remember Me",
    forgotPassword: "Forgot Password?",
  },
  ta: {
    dashboard: "டாஷ்போர்டு",
    assetModules: "சொத்து தொகுதிகள் (16)",
    searchPlaceholder: "மெனு, அட்டவணைகளைத் தேடு...",
    currentCompany: "தற்போதைய நிறுவனம்",
    profile: "சுயவிவரம்",
    settings: "அமைப்புகள்",
    logout: "வெளியேறு",
    allModules: "அனைத்து தொகுதிகள் (16)",
    backToDashboard: "டாஷ்போர்டுக்குத் திரும்பு",
    capitalizationOverview: "மூலதன மதிப்பு கண்ணோட்டம்",
    maintenanceOverview: "பராமரிப்பு கண்ணோட்டம்",
    assetSummary: "சொத்து சுருக்கம்",
    loginSubtitle: "உங்கள் கணக்கில் உள்நுழையவும்",
    signIn: "உள்நுழைக",
    rememberMe: "நினைவில் கொள்",
    forgotPassword: "கடவுச்சொல் மறந்ததா?",
  },
  hi: {
    dashboard: "डैशबोर्ड",
    assetModules: "एसेट मॉड्यूल (16)",
    searchPlaceholder: "मेनू, टेबल, फ़ीचर खोजें...",
    currentCompany: "वर्तमान कंपनी",
    profile: "प्रोफ़ाइल",
    settings: "सेटिंग्स",
    logout: "लॉगआउट",
    allModules: "सभी मॉड्यूल (16)",
    backToDashboard: "डैशबोर्ड पर वापस जाएं",
    capitalizationOverview: "पूंजीकरण अवलोकन",
    maintenanceOverview: "रखरखाव अवलोकन",
    assetSummary: "एसेट सारांश",
    loginSubtitle: "अपने खाते में लॉगिन करें",
    signIn: "साइन इन करें",
    rememberMe: "मुझे याद रखें",
    forgotPassword: "पासवर्ड भूल गए?",
  },
  ml: {
    dashboard: "ഡാഷ്ബോർഡ്",
    assetModules: "അസറ്റ് മൊഡ്യൂളുകൾ (16)",
    searchPlaceholder: "മെനുകൾ, പട്ടികകൾ തിരയുക...",
    currentCompany: "നിലവിലെ കമ്പനി",
    profile: "പ്രൊഫൈൽ",
    settings: "ക്രമീകരണങ്ങൾ",
    logout: "ലോഗൗട്ട്",
    allModules: "എല്ലാ മൊഡ്യൂളുകളും (16)",
    backToDashboard: "ഡാഷ്ബോർഡിലേക്ക് മടങ്ങുക",
    capitalizationOverview: "മൂലധന അവലോകനം",
    maintenanceOverview: "അറ്റകുറ്റപ്പണി അവലോകനം",
    assetSummary: "അസറ്റ് സംഗ്രഹം",
    loginSubtitle: "നിങ്ങളുടെ അക്കൗണ്ടിലേക്ക് ലോഗിൻ ചെയ്യുക",
    signIn: "സൈൻ ഇൻ",
    rememberMe: "എന്നെ ഓർക്കുക",
    forgotPassword: "പാസ്‌വേഡ് മറന്നോ?",
  },
};

export function getTranslations(lang: LanguageCode): TranslationDict {
  return DICTIONARIES[lang] ?? DICTIONARIES.en;
}
