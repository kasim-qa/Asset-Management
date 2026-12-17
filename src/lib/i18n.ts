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

export interface ModuleLocaleInfo {
  name: string;
  purpose: string;
  subLabel: string;
  metricLabel: string;
}

export interface TranslationDict {
  // Navigation & Topbar
  dashboard: string;
  assetModules: string;
  searchPlaceholder: string;
  noMatchingTables: string;
  currentCompany: string;
  profile: string;
  settings: string;
  security: string;
  logout: string;
  closeOtherTabs: string;
  closeAllTabs: string;
  assetAlerts: string;
  assistantTitle: string;
  assistantBody: string;

  // Login Page
  loginTitleLeft: string;
  loginTitleRight: string;
  loginSlogan: string;
  loginDesc: string;
  loginSubheading: string;
  featTracking: string;
  featMaintenance: string;
  featAnalytics: string;
  featCompliance: string;
  loginSubtitle: string;
  usernameLabel: string;
  passwordLabel: string;
  rememberMe: string;
  forgotPassword: string;
  signIn: string;
  signingIn: string;
  orDivider: string;
  healthy: string;
  resetPasswordTitle: string;
  close: string;

  // Dashboard
  localStoreBadge: string;
  supabaseBadge: string;
  allModules: string;
  groups: Record<string, string>;
  rowsLabel: string;
  capitalizationOverview: string;
  capitalizationSub: string;
  maintenanceOverview: string;
  maintenanceSub: string;
  assetSummary: string;
  activePlants: string;
  registeredAssets: string;
  insuredCoverage: string;
  workOrdersApprovals: string;
  netBookValue: string;

  // Document Pages
  backToDashboard: string;
  exportCsv: string;
  newRecordPrefix: string;
  searchRecordsPrefix: string;
  showingLabel: string;
  ofLabel: string;
  recordsLabel: string;
  actionsLabel: string;
  loadingLabel: string;
  noRecordsLabel: string;
  editLabel: string;
  createLabel: string;
  cancelLabel: string;
  saveRecordLabel: string;
  updateRecordLabel: string;
  savingLabel: string;

  // Profile & Settings
  manageProfile: string;
  nameLabel: string;
  emailLabel: string;
  saveLabel: string;
  changePassword: string;
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
  updatePassword: string;
  themeHeading: string;
  colorLabel: string;
  modeLabel: string;
  lightMode: string;
  darkMode: string;
  sidebar3dLabel: string;
  sidebarColorsLabel: string;
  onLabel: string;
  offLabel: string;
  fontsHeading: string;
  sidebarFontLabel: string;
  bodyFontLabel: string;
  languageHeading: string;
  tabsHeading: string;
  maxOpenTabsLabel: string;
  developerSettingsHeading: string;
  smartAddLabel: string;
  masterQuickLinkLabel: string;

  // Modules
  modules: Record<string, ModuleLocaleInfo>;
}

const EN_MODULES: Record<string, ModuleLocaleInfo> = {
  AssetMaster: {
    name: "Asset Master",
    purpose: "Basic & complete 18-section asset master",
    subLabel: "18-section enterprise master",
    metricLabel: "Book Value",
  },
  AssetFinancial: {
    name: "Asset Financial",
    purpose: "Financial information",
    subLabel: "Capitalization, salvage & WDV",
    metricLabel: "Net Book Value",
  },
  AssetAccounting: {
    name: "Asset Accounting",
    purpose: "GL mapping",
    subLabel: "GL accounts, cost & profit centers",
    metricLabel: "GL Mappings",
  },
  AssetLocationHistory: {
    name: "Asset Location History",
    purpose: "Location history",
    subLabel: "Branch, floor, bin & GPS trail",
    metricLabel: "Location Logs",
  },
  AssetWarranty: {
    name: "Asset Warranty",
    purpose: "Warranty records",
    subLabel: "OEM coverage & service contacts",
    metricLabel: "Warranties",
  },
  AssetCategory: {
    name: "Asset Category",
    purpose: "Tangible & intangible asset classification",
    subLabel: "Depreciation & amortisation classes",
    metricLabel: "Categories",
  },
  AssetLocation: {
    name: "Asset Location",
    purpose: "Asset locations",
    subLabel: "Plants, bays & warehouses",
    metricLabel: "Locations",
  },
  AssetAssignment: {
    name: "Asset Assignment",
    purpose: "Employee assignment",
    subLabel: "Custody by employee & dept",
    metricLabel: "Assignments",
  },
  EmployeeMaster: {
    name: "Employee Master",
    purpose: "Employees, custodians & interlinked assignments",
    subLabel: "Staff directory, assets & approvals",
    metricLabel: "Employees",
  },
  AssetTransfer: {
    name: "Asset Transfer",
    purpose: "Asset transfer history",
    subLabel: "Inter-plant & bay movements",
    metricLabel: "Transfers",
  },
  AssetAcquisition: {
    name: "Asset Acquisition",
    purpose: "Purchase and capitalization",
    subLabel: "POs, GST & capitalization",
    metricLabel: "Capitalized Value",
  },
  AssetDepreciation: {
    name: "Depreciation & Amortisation",
    purpose: "Tangible depreciation & intangible amortisation",
    subLabel: "Tangible dep. & intangible amort.",
    metricLabel: "Posted Dep. & Amort.",
  },
  DepreciationSchedule: {
    name: "Dep. & Amort. Schedule",
    purpose: "Future depreciation & amortisation schedule",
    subLabel: "Tangible & intangible FY forecasts",
    metricLabel: "Projected Dep. & Amort.",
  },
  AssetMaintenance: {
    name: "Asset Maintenance",
    purpose: "Maintenance records",
    subLabel: "Preventive, AMC & calibration",
    metricLabel: "Maintenance Spend",
  },
  MaintenanceWorkOrder: {
    name: "Maintenance Work Order",
    purpose: "Repair work orders",
    subLabel: "Open & active repair tickets",
    metricLabel: "Work Orders",
  },
  AssetVerification: {
    name: "Asset Verification",
    purpose: "Physical verification",
    subLabel: "QR/barcode floor audit checks",
    metricLabel: "Verifications",
  },
  AssetDisposal: {
    name: "Asset Disposal",
    purpose: "Disposal transactions",
    subLabel: "Scrap, auction & write-offs",
    metricLabel: "Disposal Proceeds",
  },
  AssetDocuments: {
    name: "Asset Documents",
    purpose: "Invoice, warranty and documents",
    subLabel: "GST invoices, warranties & certs",
    metricLabel: "Documents",
  },
  AssetInsurance: {
    name: "Asset Insurance",
    purpose: "Insurance information",
    subLabel: "Industrial fire & machinery policies",
    metricLabel: "Sum Insured",
  },
  AssetApproval: {
    name: "Asset Approval",
    purpose: "Approval workflow",
    subLabel: "CapEx, transfer & disposal sign-offs",
    metricLabel: "Approvals",
  },
  AssetAuditLog: {
    name: "Asset Audit Log",
    purpose: "Change history",
    subLabel: "Immutable trail of all changes",
    metricLabel: "Audit Events",
  },
};

const DICTIONARIES: Record<LanguageCode, TranslationDict> = {
  en: {
    dashboard: "Dashboard",
    assetModules: "Asset Modules (20)",
    searchPlaceholder: "Search menus, tables, features...",
    noMatchingTables: "No matching asset tables",
    currentCompany: "Current Company",
    profile: "Profile",
    settings: "Settings",
    security: "Security",
    logout: "Logout",
    closeOtherTabs: "Close Other Tabs",
    closeAllTabs: "Close All Tabs",
    assetAlerts: "Asset Alerts",
    assistantTitle: "NEXORA Asset One Assistant",
    assistantBody:
      "Jump directly to any of the 16 Asset Management modules using the dashboard tiles, left sidebar, or top search bar.",
    loginTitleLeft: "Asset",
    loginTitleRight: "Management",
    loginSlogan: "Track. Maintain. Optimize.",
    loginDesc:
      "Streamline asset tracking, simplify maintenance, and maximize lifecycle value with NEXORA Asset One.",
    loginSubheading: "Empowering Your Industrial Asset Excellence",
    featTracking: "Asset Tracking",
    featMaintenance: "Preventive Maintenance",
    featAnalytics: "Real-Time Analytics",
    featCompliance: "Compliance & Audit",
    loginSubtitle: "Login to Your Account",
    usernameLabel: "Username / Email",
    passwordLabel: "Password",
    rememberMe: "Remember Me",
    forgotPassword: "Forgot Password?",
    signIn: "Sign In",
    signingIn: "Signing In...",
    orDivider: "OR",
    healthy: "Healthy",
    resetPasswordTitle: "Reset Password",
    close: "Close",
    localStoreBadge: "Local Store (Ready for Supabase)",
    supabaseBadge: "Supabase PostgreSQL",
    allModules: "All Modules (20)",
    groups: {
      "Core Registry": "Core Registry",
      "Lifecycle & Finance": "Lifecycle & Finance",
      "Maintenance & Audit": "Maintenance & Audit",
      "Compliance & Governance": "Compliance & Governance",
    },
    rowsLabel: "rows",
    capitalizationOverview: "Capitalization Overview",
    capitalizationSub: "₹ in Lakhs • click a month for detail",
    maintenanceOverview: "Maintenance Overview",
    maintenanceSub: "₹ in Lakhs • Preventive & Breakdown spend",
    assetSummary: "Asset Summary",
    activePlants: "Active Plants / Locations",
    registeredAssets: "Registered Industrial Assets",
    insuredCoverage: "Insured Coverage",
    workOrdersApprovals: "Work Orders / Approvals",
    netBookValue: "Net Active Book Value",
    backToDashboard: "Back to Dashboard",
    exportCsv: "Export CSV",
    newRecordPrefix: "New",
    searchRecordsPrefix: "Search",
    showingLabel: "Showing",
    ofLabel: "of",
    recordsLabel: "records",
    actionsLabel: "Actions",
    loadingLabel: "Loading records...",
    noRecordsLabel: "No records found.",
    editLabel: "Edit",
    createLabel: "Create",
    cancelLabel: "Cancel",
    saveRecordLabel: "Save Record",
    updateRecordLabel: "Update Record",
    savingLabel: "Saving...",
    manageProfile: "Manage Profile",
    nameLabel: "Name *",
    emailLabel: "Email",
    saveLabel: "Save",
    changePassword: "Change Password",
    currentPassword: "Current Password",
    newPassword: "New Password",
    confirmPassword: "Confirm Password",
    updatePassword: "Update Password",
    themeHeading: "Theme",
    colorLabel: "Color",
    modeLabel: "Mode",
    lightMode: "Light Mode",
    darkMode: "Dark Mode",
    sidebar3dLabel: "Sidebar 3D hover effect",
    sidebarColorsLabel: "Sidebar icon colors",
    onLabel: "On",
    offLabel: "Off",
    fontsHeading: "Fonts",
    sidebarFontLabel: "Sidebar font",
    bodyFontLabel: "Body font (dashboard & all pages)",
    languageHeading: "Language",
    tabsHeading: "Tabs",
    maxOpenTabsLabel: "Max open tabs",
    developerSettingsHeading: "Developer Settings",
    smartAddLabel: "Smart Add (asset documents)",
    masterQuickLinkLabel: "Master Quick Link (Asset/Location/Category icon)",
    modules: EN_MODULES,
  },
  ta: {
    dashboard: "டாஷ்போர்டு",
    assetModules: "சொத்து தொகுதிகள் (20)",
    searchPlaceholder: "மெனு, அட்டவணைகளைத் தேடுங்கள்...",
    noMatchingTables: "பொருந்தும் அட்டவணைகள் இல்லை",
    currentCompany: "தற்போதைய நிறுவனம்",
    profile: "சுயவிவரம்",
    settings: "அமைப்புகள்",
    security: "பாதுகாப்பு",
    logout: "வெளியேறு",
    closeOtherTabs: "மற்ற தாவல்களை மூடு",
    closeAllTabs: "அனைத்து தாவல்களையும் மூடு",
    assetAlerts: "சொத்து எச்சரிக்கைகள்",
    assistantTitle: "NEXORA Asset One உதவியாளர்",
    assistantBody:
      "டாஷ்போர்டு அட்டைகள், இடது பக்கப்பட்டி அல்லது மேல் தேடல் மூலம் 16 சொத்து மேலாண்மை தொகுதிகளுக்கும் உடனே செல்லலாம்.",
    loginTitleLeft: "சொத்து",
    loginTitleRight: "மேலாண்மை",
    loginSlogan: "கண்காணி. பராமரி. மேம்படுத்து.",
    loginDesc:
      "NEXORA Asset One மூலம் சொத்து கண்காணிப்பு, பராமரிப்பு மற்றும் முழு ஆயுட்கால மதிப்பை எளிதாக்குங்கள்.",
    loginSubheading: "தொழில்துறை சொத்து சிறப்பிற்கு வலுசேர்க்கிறது",
    featTracking: "சொத்து கண்காணிப்பு",
    featMaintenance: "தடுப்பு பராமரிப்பு",
    featAnalytics: "நிகழ்நேர பகுப்பாய்வு",
    featCompliance: "இணக்கம் & தணிக்கை",
    loginSubtitle: "உங்கள் கணக்கில் உள்நுழையவும்",
    usernameLabel: "பயனர்பெயர் / மின்னஞ்சல்",
    passwordLabel: "கடவுச்சொல்",
    rememberMe: "நினைவில் கொள்",
    forgotPassword: "கடவுச்சொல் மறந்ததா?",
    signIn: "உள்நுழைக",
    signingIn: "உள்நுழைகிறது...",
    orDivider: "அல்லது",
    healthy: "சீரானது",
    resetPasswordTitle: "கடவுச்சொல்லை மீட்டமைக்கவும்",
    close: "மூடு",
    localStoreBadge: "உள்ளூர் சேமிப்பகம் (Supabase தயார்)",
    supabaseBadge: "Supabase PostgreSQL",
    allModules: "அனைத்து தொகுதிகள் (20)",
    groups: {
      "Core Registry": "முதன்மை பதிவு",
      "Lifecycle & Finance": "ஆயுட்காலம் & நிதி",
      "Maintenance & Audit": "பராமரிப்பு & தணிக்கை",
      "Compliance & Governance": "இணக்கம் & நிர்வாகம்",
    },
    rowsLabel: "வரிசைகள்",
    capitalizationOverview: "மூலதனமயமாக்கல் கண்ணோட்டம்",
    capitalizationSub: "₹ லட்சங்களில் • விவரங்களுக்கு மாதத்தைக் கிளிக் செய்க",
    maintenanceOverview: "பராமரிப்பு கண்ணோட்டம்",
    maintenanceSub: "₹ லட்சங்களில் • தடுப்பு & பழுது செலவு",
    assetSummary: "சொத்து சுருக்கம்",
    activePlants: "செயல்படும் ஆலைகள் / இடங்கள்",
    registeredAssets: "பதிவுசெய்யப்பட்ட தொழில்துறை சொத்துகள்",
    insuredCoverage: "காப்பீட்டுத் தொகை",
    workOrdersApprovals: "பணி ஆணைகள் / ஒப்புதல்கள்",
    netBookValue: "நிகர புத்தக மதிப்பு",
    backToDashboard: "டாஷ்போர்டுக்குத் திரும்பு",
    exportCsv: "CSV பதிவிறக்கம்",
    newRecordPrefix: "புதிய",
    searchRecordsPrefix: "தேடு",
    showingLabel: "காண்பிப்பது",
    ofLabel: "/",
    recordsLabel: "பதிவுகள்",
    actionsLabel: "செயல்கள்",
    loadingLabel: "பதிவுகள் ஏற்றப்படுகின்றன...",
    noRecordsLabel: "பதிவுகள் எதுவும் இல்லை.",
    editLabel: "திருத்து",
    createLabel: "உருவாக்கு",
    cancelLabel: "ரத்து செய்",
    saveRecordLabel: "பதிவைச் சேமி",
    updateRecordLabel: "பதிவைப் புதுப்பி",
    savingLabel: "சேமிக்கிறது...",
    manageProfile: "சுயவிவரத்தை நிர்வகி",
    nameLabel: "பெயர் *",
    emailLabel: "மின்னஞ்சல்",
    saveLabel: "சேமி",
    changePassword: "கடவுச்சொல்லை மாற்று",
    currentPassword: "தற்போதைய கடவுச்சொல்",
    newPassword: "புதிய கடவுச்சொல்",
    confirmPassword: "கடவுச்சொல்லை உறுதி செய்",
    updatePassword: "கடவுச்சொல்லைப் புதுப்பி",
    themeHeading: "தீம்",
    colorLabel: "நிறம்",
    modeLabel: "பயன்முறை",
    lightMode: "ஒளி பயன்முறை",
    darkMode: "இருண்ட பயன்முறை",
    sidebar3dLabel: "பக்கப்பட்டி 3D ஹோவர் விளைவு",
    sidebarColorsLabel: "பக்கப்பட்டி ஐகான் நிறங்கள்",
    onLabel: "இயக்கு",
    offLabel: "நிறுத்து",
    fontsHeading: "எழுத்துருக்கள்",
    sidebarFontLabel: "பக்கப்பட்டி எழுத்துரு",
    bodyFontLabel: "உடல் எழுத்துரு (டாஷ்போர்டு & அனைத்து பக்கங்கள்)",
    languageHeading: "மொழி",
    tabsHeading: "தாவல்கள்",
    maxOpenTabsLabel: "அதிகபட்ச திறந்த தாவல்கள்",
    developerSettingsHeading: "டெவலப்பர் அமைப்புகள்",
    smartAddLabel: "ஸ்மார்ட் சேர்ப்பு (சொத்து ஆவணங்கள்)",
    masterQuickLinkLabel: "விரைவு இணைப்பு (சொத்து/இடம்/வகை ஐகான்)",
    modules: {
      AssetMaster: {
        name: "சொத்து முதன்மை",
        purpose: "முக்கிய சொத்து & 18 பிரிவு விவரங்கள்",
        subLabel: "18 பிரிவு நிறுவன முதன்மை பதிவு",
        metricLabel: "புத்தக மதிப்பு",
      },
      AssetFinancial: {
        name: "சொத்து நிதி",
        purpose: "நிதி தகவல்கள்",
        subLabel: "மூலதனம், எஞ்சிய மதிப்பு & WDV",
        metricLabel: "நிகர புத்தக மதிப்பு",
      },
      AssetAccounting: {
        name: "சொத்து கணக்கியல்",
        purpose: "GL கணக்கு இணைப்பு",
        subLabel: "GL கணக்குகள் & செலவு மையம்",
        metricLabel: "GL இணைப்புகள்",
      },
      AssetLocationHistory: {
        name: "சொத்து இட வரலாறு",
        purpose: "இருப்பிட வரலாறு",
        subLabel: "கிளை, தளம், பின் & GPS பதிவு",
        metricLabel: "இடப் பதிவுகள்",
      },
      AssetWarranty: {
        name: "சொத்து உத்தரவாதம்",
        purpose: "உத்தரவாத பதிவுகள்",
        subLabel: "OEM காப்பீடு & சேவை தொடர்பு",
        metricLabel: "உத்தரவாதங்கள்",
      },
      AssetCategory: {
        name: "சொத்து வகை",
        purpose: "பருப்பொருள் & அருவ சொத்து வகைப்பாடு",
        subLabel: "தேய்மானம் & கழிவு பிரிவுகள்",
        metricLabel: "வகைகள்",
      },
      AssetLocation: {
        name: "சொத்து இடம்",
        purpose: "சொத்து இருப்பிடங்கள்",
        subLabel: "ஆலைகள், பிரிவுகள் & கிடங்குகள்",
        metricLabel: "இடங்கள்",
      },
      AssetAssignment: {
        name: "சொத்து ஒதுக்கீடு",
        purpose: "ஊழியர் ஒதுக்கீடு",
        subLabel: "ஊழியர் & துறை வாரியான பொறுப்பு",
        metricLabel: "ஒதுக்கீடுகள்",
      },
      EmployeeMaster: {
        name: "ஊழியர் முதன்மை",
        purpose: "ஊழியர்கள், பொறுப்பாளர்கள் & சொத்து இணைப்புகள்",
        subLabel: "பணியாளர் விவரம், சொத்துகள் & ஒப்புதல்கள்",
        metricLabel: "ஊழியர்கள்",
      },
      AssetTransfer: {
        name: "சொத்து மாற்றம்",
        purpose: "சொத்து மாற்ற வரலாறு",
        subLabel: "ஆலைகளுக்கு இடையேயான நகர்வுகள்",
        metricLabel: "மாற்றங்கள்",
      },
      AssetAcquisition: {
        name: "சொத்து கொள்முதல்",
        purpose: "கொள்முதல் & மூலதனமயமாக்கல்",
        subLabel: "PO, GST & மூலதன பதிவு",
        metricLabel: "மூலதன மதிப்பு",
      },
      AssetDepreciation: {
        name: "தேய்மானம் & கழிவு",
        purpose: "பருப்பொருள் தேய்மானம் & அருவ சொத்து கழிவு",
        subLabel: "FY 2026-27 பதிவு செய்யப்பட்டவை",
        metricLabel: "தேய்மானம் & கழிவு",
      },
      DepreciationSchedule: {
        name: "தேய்மானம் & கழிவு அட்டவணை",
        purpose: "எதிர்கால தேய்மானம் & கழிவு அட்டவணை",
        subLabel: "வரவிருக்கும் நிதியாண்டு கணிப்புகள்",
        metricLabel: "கணிக்கப்பட்ட கழிவு",
      },
      AssetMaintenance: {
        name: "சொத்து பராமரிப்பு",
        purpose: "பராமரிப்பு பதிவுகள்",
        subLabel: "தடுப்பு, AMC & அளவுத்திருத்தம்",
        metricLabel: "பராமரிப்பு செலவு",
      },
      MaintenanceWorkOrder: {
        name: "பராமரிப்பு பணி ஆணை",
        purpose: "பழுதுபார்ப்பு பணி ஆணைகள்",
        subLabel: "திறந்த & நடப்பில் உள்ள பணிகள்",
        metricLabel: "பணி ஆணைகள்",
      },
      AssetVerification: {
        name: "சொத்து சரிபார்ப்பு",
        purpose: "நேரடி சரிபார்ப்பு",
        subLabel: "QR/பார்கோடு தள தணிக்கை",
        metricLabel: "சரிபார்ப்புகள்",
      },
      AssetDisposal: {
        name: "சொத்து அகற்றல்",
        purpose: "அகற்றல் பரிவர்த்தனைகள்",
        subLabel: "பழைய விற்பனை, ஏலம் & தள்ளுபடி",
        metricLabel: "அகற்றல் வருமானம்",
      },
      AssetDocuments: {
        name: "சொத்து ஆவணங்கள்",
        purpose: "விலைப்பட்டியல், உத்தரவாதம் & ஆவணங்கள்",
        subLabel: "GST ரசீதுகள், உத்தரவாதங்கள் & சான்றுகள்",
        metricLabel: "ஆவணங்கள்",
      },
      AssetInsurance: {
        name: "சொத்து காப்பீடு",
        purpose: "காப்பீட்டு தகவல்கள்",
        subLabel: "தொழில்துறை தீ & இயந்திர பாலிசிகள்",
        metricLabel: "காப்பீட்டுத் தொகை",
      },
      AssetApproval: {
        name: "சொத்து ஒப்புதல்",
        purpose: "ஒப்புதல் செயல்முறை",
        subLabel: "CapEx, மாற்றம் & அகற்றல் அனுமதிகள்",
        metricLabel: "ஒப்புதல்கள்",
      },
      AssetAuditLog: {
        name: "சொத்து தணிக்கை பதிவு",
        purpose: "மாற்ற வரலாறு",
        subLabel: "அனைத்து மாற்றங்களின் மாறாத பதிவு",
        metricLabel: "தணிக்கை நிகழ்வுகள்",
      },
    },
  },
  hi: {
    dashboard: "डैशबोर्ड",
    assetModules: "एसेट मॉड्यूल (20)",
    searchPlaceholder: "मेनू, टेबल, फ़ीचर खोजें...",
    noMatchingTables: "कोई मेल खाती एसेट टेबल नहीं मिली",
    currentCompany: "वर्तमान कंपनी",
    profile: "प्रोफ़ाइल",
    settings: "सेटिंग्स",
    security: "सुरक्षा",
    logout: "लॉगआउट",
    closeOtherTabs: "अन्य टैब बंद करें",
    closeAllTabs: "सभी टैब बंद करें",
    assetAlerts: "एसेट अलर्ट",
    assistantTitle: "NEXORA Asset One सहायक",
    assistantBody:
      "डैशबोर्ड टाइल्स, बाएँ साइडबार या शीर्ष खोज बार से सभी 16 एसेट मैनेजमेंट मॉड्यूल पर सीधे जाएँ।",
    loginTitleLeft: "एसेट",
    loginTitleRight: "मैनेजमेंट",
    loginSlogan: "ट्रैक करें। संभालें। बेहतर बनाएं।",
    loginDesc:
      "NEXORA Asset One के साथ एसेट ट्रैकिंग, रखरखाव और संपूर्ण जीवनचक्र मूल्य को सरल और अधिकतम बनाएं।",
    loginSubheading: "आपकी औद्योगिक संपत्ति उत्कृष्टता को सशक्त बनाना",
    featTracking: "एसेट ट्रैकिंग",
    featMaintenance: "निवारक रखरखाव",
    featAnalytics: "रीयल-टाइम विश्लेषण",
    featCompliance: "अनुपालन एवं ऑडिट",
    loginSubtitle: "अपने खाते में लॉगिन करें",
    usernameLabel: "यूज़रनेम / ईमेल",
    passwordLabel: "पासवर्ड",
    rememberMe: "मुझे याद रखें",
    forgotPassword: "पासवर्ड भूल गए?",
    signIn: "साइन इन करें",
    signingIn: "साइन इन हो रहा है...",
    orDivider: "या",
    healthy: "स्वस्थ",
    resetPasswordTitle: "पासवर्ड रीसेट करें",
    close: "बंद करें",
    localStoreBadge: "लोकल स्टोर (Supabase के लिए तैयार)",
    supabaseBadge: "Supabase PostgreSQL",
    allModules: "सभी मॉड्यूल (20)",
    groups: {
      "Core Registry": "मुख्य रजिस्ट्री",
      "Lifecycle & Finance": "जीवनचक्र एवं वित्त",
      "Maintenance & Audit": "रखरखाव एवं ऑडिट",
      "Compliance & Governance": "अनुपालन एवं शासन",
    },
    rowsLabel: "पंक्तियाँ",
    capitalizationOverview: "पूंजीकरण अवलोकन",
    capitalizationSub: "₹ लाख में • विवरण के लिए माह पर क्लिक करें",
    maintenanceOverview: "रखरखाव अवलोकन",
    maintenanceSub: "₹ लाख में • निवारक एवं मरम्मत व्यय",
    assetSummary: "एसेट सारांश",
    activePlants: "सक्रिय संयंत्र / स्थान",
    registeredAssets: "पंजीकृत औद्योगिक संपत्तियाँ",
    insuredCoverage: "बीमित कवरेज",
    workOrdersApprovals: "वर्क ऑर्डर / अनुमोदन",
    netBookValue: "शुद्ध सक्रिय बही मूल्य",
    backToDashboard: "डैशबोर्ड पर वापस जाएँ",
    exportCsv: "CSV निर्यात करें",
    newRecordPrefix: "नया",
    searchRecordsPrefix: "खोजें",
    showingLabel: "दिखा रहे हैं",
    ofLabel: "में से",
    recordsLabel: "रिकॉर्ड",
    actionsLabel: "क्रियाएँ",
    loadingLabel: "रिकॉर्ड लोड हो रहे हैं...",
    noRecordsLabel: "कोई रिकॉर्ड नहीं मिला।",
    editLabel: "संपादित करें",
    createLabel: "बनाएँ",
    cancelLabel: "रद्द करें",
    saveRecordLabel: "रिकॉर्ड सहेजें",
    updateRecordLabel: "रिकॉर्ड अपडेट करें",
    savingLabel: "सहेजा जा रहा है...",
    manageProfile: "प्रोफ़ाइल प्रबंधित करें",
    nameLabel: "नाम *",
    emailLabel: "ईमेल",
    saveLabel: "सहेजें",
    changePassword: "पासवर्ड बदलें",
    currentPassword: "वर्तमान पासवर्ड",
    newPassword: "नया पासवर्ड",
    confirmPassword: "पासवर्ड की पुष्टि करें",
    updatePassword: "पासवर्ड अपडेट करें",
    themeHeading: "थीम",
    colorLabel: "रंग",
    modeLabel: "मोड",
    lightMode: "लाइट मोड",
    darkMode: "डार्क मोड",
    sidebar3dLabel: "साइडबार 3D होवर प्रभाव",
    sidebarColorsLabel: "साइडबार आइकन रंग",
    onLabel: "चालू",
    offLabel: "बंद",
    fontsHeading: "फ़ॉन्ट्स",
    sidebarFontLabel: "साइडबार फ़ॉन्ट",
    bodyFontLabel: "बॉडी फ़ॉन्ट (डैशबोर्ड व सभी पृष्ठ)",
    languageHeading: "भाषा",
    tabsHeading: "टैब्स",
    maxOpenTabsLabel: "अधिकतम खुले टैब",
    developerSettingsHeading: "डेवलपर सेटिंग्स",
    smartAddLabel: "स्मार्ट ऐड (एसेट दस्तावेज़)",
    masterQuickLinkLabel: "मास्टर क्विक लिंक (एसेट/स्थान/श्रेणी आइकन)",
    modules: {
      AssetMaster: {
        name: "एसेट मास्टर",
        purpose: "मुख्य संपत्ति और 18-खंड विवरण",
        subLabel: "18-खंड एंटरप्राइज़ मास्टर",
        metricLabel: "बही मूल्य",
      },
      AssetFinancial: {
        name: "एसेट वित्तीय",
        purpose: "वित्तीय जानकारी",
        subLabel: "पूंजीकरण, अवशिष्ट मूल्य व WDV",
        metricLabel: "शुद्ध बही मूल्य",
      },
      AssetAccounting: {
        name: "एसेट लेखांकन",
        purpose: "GL खाता मैपिंग",
        subLabel: "GL खाते, लागत व लाभ केंद्र",
        metricLabel: "GL मैपिंग",
      },
      AssetLocationHistory: {
        name: "एसेट स्थान इतिहास",
        purpose: "स्थान इतिहास",
        subLabel: "शाखा, तल, बिन व GPS ट्रैक",
        metricLabel: "स्थान लॉग",
      },
      AssetWarranty: {
        name: "एसेट वारंटी",
        purpose: "वारंटी रिकॉर्ड",
        subLabel: "OEM कवरेज व सेवा संपर्क",
        metricLabel: "वारंटी",
      },
      AssetCategory: {
        name: "एसेट श्रेणी",
        purpose: "मूर्त व अमूर्त संपत्ति वर्गीकरण",
        subLabel: "मूल्यह्रास व परिशोधन वर्ग",
        metricLabel: "श्रेणियाँ",
      },
      AssetLocation: {
        name: "एसेट स्थान",
        purpose: "संपत्ति स्थान",
        subLabel: "संयंत्र, बे और गोदाम",
        metricLabel: "स्थान",
      },
      AssetAssignment: {
        name: "एसेट आवंटन",
        purpose: "कर्मचारी आवंटन",
        subLabel: "कर्मचारी व विभाग अनुसार अभिरक्षा",
        metricLabel: "आवंटन",
      },
      EmployeeMaster: {
        name: "कर्मचारी मास्टर",
        purpose: "कर्मचारी, अभिरक्षक और इंटरलिंक्ड आवंटन",
        subLabel: "स्टाफ डायरेक्टरी, एसेट और अनुमोदन",
        metricLabel: "कर्मचारी",
      },
      AssetTransfer: {
        name: "एसेट स्थानांतरण",
        purpose: "संपत्ति स्थानांतरण इतिहास",
        subLabel: "अंतर-संयंत्र एवं बे आवाजाही",
        metricLabel: "स्थानांतरण",
      },
      AssetAcquisition: {
        name: "एसेट अधिग्रहण",
        purpose: "खरीद और पूंजीकरण",
        subLabel: "PO, GST और पूंजीकरण",
        metricLabel: "पूंजीकृत मूल्य",
      },
      AssetDepreciation: {
        name: "मूल्यह्रास व परिशोधन",
        purpose: "मूर्त मूल्यह्रास एवं अमूर्त परिशोधन",
        subLabel: "FY 2026-27 पोस्ट प्रविष्टियाँ",
        metricLabel: "मूल्यह्रास व परिशोधन",
      },
      DepreciationSchedule: {
        name: "मूल्यह्रास व परिशोधन अनुसूची",
        purpose: "भविष्य की मूल्यह्रास व परिशोधन अनुसूची",
        subLabel: "आगामी वित्तीय वर्ष अनुमान",
        metricLabel: "अनुमानित राशि",
      },
      AssetMaintenance: {
        name: "एसेट रखरखाव",
        purpose: "रखरखाव रिकॉर्ड",
        subLabel: "निवारक, AMC व अंशांकन",
        metricLabel: "रखरखाव व्यय",
      },
      MaintenanceWorkOrder: {
        name: "रखरखाव कार्य आदेश",
        purpose: "मरम्मत कार्य आदेश",
        subLabel: "खुले व सक्रिय मरम्मत टिकट",
        metricLabel: "कार्य आदेश",
      },
      AssetVerification: {
        name: "एसेट सत्यापन",
        purpose: "भौतिक सत्यापन",
        subLabel: "QR/बारकोड फ़्लोर ऑडिट जांच",
        metricLabel: "सत्यापन",
      },
      AssetDisposal: {
        name: "एसेट निपटान",
        purpose: "निपटान लेन-देन",
        subLabel: "स्क्रैप, नीलामी व राइट-ऑफ",
        metricLabel: "निपटान प्राप्तियाँ",
      },
      AssetDocuments: {
        name: "एसेट दस्तावेज़",
        purpose: "चालान, वारंटी और दस्तावेज़",
        subLabel: "GST चालान, वारंटी व प्रमाणपत्र",
        metricLabel: "दस्तावेज़",
      },
      AssetInsurance: {
        name: "एसेट बीमा",
        purpose: "बीमा जानकारी",
        subLabel: "औद्योगिक अग्नि व मशीनरी पॉलिसी",
        metricLabel: "बीमा राशि",
      },
      AssetApproval: {
        name: "एसेट अनुमोदन",
        purpose: "अनुमोदन कार्यप्रवाह",
        subLabel: "CapEx, स्थानांतरण व निपटान स्वीकृति",
        metricLabel: "अनुमोदन",
      },
      AssetAuditLog: {
        name: "एसेट ऑडिट लॉग",
        purpose: "परिवर्तन इतिहास",
        subLabel: "सभी परिवर्तनों का अपरिवर्तनीय रिकॉर्ड",
        metricLabel: "ऑडिट घटनाएँ",
      },
    },
  },
  ml: {
    dashboard: "ഡാഷ്ബോർഡ്",
    assetModules: "അസറ്റ് മൊഡ്യൂളുകൾ (20)",
    searchPlaceholder: "മെനുകൾ, പട്ടികകൾ തിരയുക...",
    noMatchingTables: "പൊരുത്തപ്പെടുന്ന പട്ടികകളില്ല",
    currentCompany: "നിലവിലെ കമ്പനി",
    profile: "പ്രൊഫൈൽ",
    settings: "ക്രമീകരണങ്ങൾ",
    security: "സുരക്ഷ",
    logout: "ലോഗൗട്ട്",
    closeOtherTabs: "മറ്റ് ടാബുകൾ അടയ്ക്കുക",
    closeAllTabs: "എല്ലാ ടാബുകളും അടയ്ക്കുക",
    assetAlerts: "അസറ്റ് മുന്നറിയിപ്പുകൾ",
    assistantTitle: "NEXORA Asset One സഹായി",
    assistantBody:
      "ഡാഷ്ബോർഡ് ടൈലുകൾ, ഇടത് സൈഡ്ബാർ അല്ലെങ്കിൽ മുകളിലെ തിരയൽ വഴി 16 അസറ്റ് മൊഡ്യൂളുകളിലേക്കും നേരിട്ട് പോകാം.",
    loginTitleLeft: "അസറ്റ്",
    loginTitleRight: "മാനേജ്മെന്റ്",
    loginSlogan: "ട്രാക്ക് ചെയ്യുക. പരിപാലിക്കുക. മെച്ചപ്പെടുത്തുക.",
    loginDesc:
      "NEXORA Asset One ഉപയോഗിച്ച് അസറ്റ് ട്രാക്കിംഗ്, പരിപാലനം, ലൈഫ്‌സൈക്കിൾ മൂല്യം എന്നിവ ലളിതവും പരമാവധിയുമാക്കുക.",
    loginSubheading: "വ്യാവസായിക ആസ്തി മികവ് ശക്തിപ്പെടുത്തുന്നു",
    featTracking: "അസറ്റ് ട്രാക്കിംഗ്",
    featMaintenance: "പ്രതിരോധ അറ്റകുറ്റപ്പണി",
    featAnalytics: "തൽസമയ വിശകലനം",
    featCompliance: "നിയമപാലനവും ഓഡിറ്റും",
    loginSubtitle: "നിങ്ങളുടെ അക്കൗണ്ടിലേക്ക് ലോഗിൻ ചെയ്യുക",
    usernameLabel: "ഉപയോക്തൃനാമം / ഇമെയിൽ",
    passwordLabel: "പാസ്‌വേഡ്",
    rememberMe: "എന്നെ ഓർക്കുക",
    forgotPassword: "പാസ്‌വേഡ് മറന്നോ?",
    signIn: "സൈൻ ഇൻ",
    signingIn: "സൈൻ ഇൻ ചെയ്യുന്നു...",
    orDivider: "അല്ലെങ്കിൽ",
    healthy: "ആരോഗ്യകരം",
    resetPasswordTitle: "പാസ്‌വേഡ് പുനഃസജ്ജമാക്കുക",
    close: "അടയ്ക്കുക",
    localStoreBadge: "ലോക്കൽ സ്റ്റോർ (Supabase തയ്യാർ)",
    supabaseBadge: "Supabase PostgreSQL",
    allModules: "എല്ലാ മൊഡ്യൂളുകളും (20)",
    groups: {
      "Core Registry": "പ്രധാന രജിസ്ട്രി",
      "Lifecycle & Finance": "ലൈഫ്‌സൈക്കിളും ധനകാര്യവും",
      "Maintenance & Audit": "അറ്റകുറ്റപ്പണിയും ഓഡിറ്റും",
      "Compliance & Governance": "നിയമപാലനവും ഭരണവും",
    },
    rowsLabel: "വരികൾ",
    capitalizationOverview: "മൂലധനവൽക്കരണ അവലോകനം",
    capitalizationSub: "₹ ലക്ഷങ്ങളിൽ • വിശദാംശങ്ങൾക്കായി മാസത്തിൽ ക്ലിക്ക് ചെയ്യുക",
    maintenanceOverview: "അറ്റകുറ്റപ്പണി അവലോകനം",
    maintenanceSub: "₹ ലക്ഷങ്ങളിൽ • പ്രതിരോധ & അറ്റകുറ്റപ്പണി ചെലവ്",
    assetSummary: "അസറ്റ് സംഗ്രഹം",
    activePlants: "സജീവ പ്ലാന്റുകൾ / സ്ഥലങ്ങൾ",
    registeredAssets: "രജിസ്റ്റർ ചെയ്ത വ്യാവസായിക ആസ്തികൾ",
    insuredCoverage: "ഇൻഷുറൻസ് കവറേജ്",
    workOrdersApprovals: "വർക്ക് ഓർഡറുകൾ / അംഗീകാരങ്ങൾ",
    netBookValue: "ആകെ സജീവ ബുക്ക് മൂല്യം",
    backToDashboard: "ഡാഷ്ബോർഡിലേക്ക് മടങ്ങുക",
    exportCsv: "CSV എക്സ്പോർട്ട്",
    newRecordPrefix: "പുതിയ",
    searchRecordsPrefix: "തിരയുക",
    showingLabel: "കാണിക്കുന്നത്",
    ofLabel: "/",
    recordsLabel: "രേഖകൾ",
    actionsLabel: "പ്രവർത്തനങ്ങൾ",
    loadingLabel: "രേഖകൾ ലോഡ് ചെയ്യുന്നു...",
    noRecordsLabel: "രേഖകളൊന്നും കണ്ടെത്തിയില്ല.",
    editLabel: "തിരുത്തുക",
    createLabel: "സൃഷ്ടിക്കുക",
    cancelLabel: "റദ്ദാക്കുക",
    saveRecordLabel: "രേഖ സേവ് ചെയ്യുക",
    updateRecordLabel: "രേഖ അപ്ഡേറ്റ് ചെയ്യുക",
    savingLabel: "സേവ് ചെയ്യുന്നു...",
    manageProfile: "പ്രൊഫൈൽ നിയന്ത്രിക്കുക",
    nameLabel: "പേര് *",
    emailLabel: "ഇമെയിൽ",
    saveLabel: "സേവ്",
    changePassword: "പാസ്‌വേഡ് മാറ്റുക",
    currentPassword: "നിലവിലെ പാസ്‌വേഡ്",
    newPassword: "പുതിയ പാസ്‌വേഡ്",
    confirmPassword: "പാസ്‌വേഡ് സ്ഥിരീകരിക്കുക",
    updatePassword: "പാസ്‌വേഡ് അപ്ഡേറ്റ് ചെയ്യുക",
    themeHeading: "തീം",
    colorLabel: "നിറം",
    modeLabel: "മോഡ്",
    lightMode: "ലൈറ്റ് മോഡ്",
    darkMode: "ഡാർക്ക് മോഡ്",
    sidebar3dLabel: "സൈഡ്ബാർ 3D ഹോവർ ഇഫക്റ്റ്",
    sidebarColorsLabel: "സൈഡ്ബാർ ഐക്കൺ നിറങ്ങൾ",
    onLabel: "ഓൺ",
    offLabel: "ഓഫ്",
    fontsHeading: "ഫോണ്ടുകൾ",
    sidebarFontLabel: "സൈഡ്ബാർ ഫോണ്ട്",
    bodyFontLabel: "ബോഡി ഫോണ്ട് (ഡാഷ്ബോർഡും എല്ലാ പേജുകളും)",
    languageHeading: "ഭാഷ",
    tabsHeading: "ടാബുകൾ",
    maxOpenTabsLabel: "പരമാവധി തുറന്ന ടാബുകൾ",
    developerSettingsHeading: "ഡെവലപ്പർ ക്രമീകരണങ്ങൾ",
    smartAddLabel: "സ്മാർട്ട് ആഡ് (അസറ്റ് രേഖകൾ)",
    masterQuickLinkLabel: "മാസ്റ്റർ ക്വിക്ക് ലിങ്ക് (അസറ്റ്/സ്ഥലം/വിഭാഗം ഐക്കൺ)",
    modules: {
      AssetMaster: {
        name: "അസറ്റ് മാസ്റ്റർ",
        purpose: "പ്രധാന ആസ്തി & 18 വിഭാഗ വിവരങ്ങൾ",
        subLabel: "18-വിഭാഗ എന്റർപ്രൈസ് മാസ്റ്റർ",
        metricLabel: "ബുക്ക് മൂല്യം",
      },
      AssetFinancial: {
        name: "അസറ്റ് ഫിനാൻഷ്യൽ",
        purpose: "സാമ്പത്തിക വിവരങ്ങൾ",
        subLabel: "മൂലധനം, അവശിഷ്ട മൂല്യം & WDV",
        metricLabel: "നെറ്റ് ബുക്ക് മൂല്യം",
      },
      AssetAccounting: {
        name: "അസറ്റ് അക്കൗണ്ടിംഗ്",
        purpose: "GL മാപ്പിംഗ്",
        subLabel: "GL അക്കൗണ്ടുകൾ & കോസ്റ്റ് സെന്റർ",
        metricLabel: "GL മാപ്പിംഗുകൾ",
      },
      AssetLocationHistory: {
        name: "അസറ്റ് ലൊക്കേഷൻ ചരിത്രം",
        purpose: "സ്ഥാന ചരിത്രം",
        subLabel: "ബ്രാഞ്ച്, ഫ്ലോർ, ബിൻ & GPS ട്രെയിൽ",
        metricLabel: "ലൊക്കേഷൻ ലോഗുകൾ",
      },
      AssetWarranty: {
        name: "അസറ്റ് വാറന്റി",
        purpose: "വാറന്റി രേഖകൾ",
        subLabel: "OEM കവറേജും സർവീസ് കോൺടാക്റ്റും",
        metricLabel: "വാറന്റികൾ",
      },
      AssetCategory: {
        name: "അസറ്റ് വിഭാഗം",
        purpose: "ദൃശ്യ & അദൃശ്യ ആസ്തി വർഗ്ഗീകരണം",
        subLabel: "മൂല്യത്തകർച്ച & അമോർട്ടൈസേഷൻ വിഭാഗങ്ങൾ",
        metricLabel: "വിഭാഗങ്ങൾ",
      },
      AssetLocation: {
        name: "അസറ്റ് സ്ഥലം",
        purpose: "ആസ്തി സ്ഥാനങ്ങൾ",
        subLabel: "പ്ലാന്റുകൾ, ബേകൾ & വെയർഹൗസുകൾ",
        metricLabel: "സ്ഥലങ്ങൾ",
      },
      AssetAssignment: {
        name: "അസറ്റ് അസൈൻമെന്റ്",
        purpose: "ജീവനക്കാരുടെ ചുമതല",
        subLabel: "ജീവനക്കാരൻ & വകുപ്പ് പ്രകാരം",
        metricLabel: "അസൈൻമെന്റുകൾ",
      },
      EmployeeMaster: {
        name: "ജീവനക്കാരുടെ മാസ്റ്റർ",
        purpose: "ജീവനക്കാർ, കസ്റ്റോഡിയൻമാർ & അസറ്റ് ലിങ്കുകൾ",
        subLabel: "സ്റ്റാഫ് ഡയറക്ടറി, അസറ്റുകൾ & അനുമതികൾ",
        metricLabel: "ജീവനക്കാർ",
      },
      AssetTransfer: {
        name: "അസറ്റ് ട്രാൻസ്ഫർ",
        purpose: "ആസ്തി കൈമാറ്റ ചരിത്രം",
        subLabel: "പ്ലാന്റുകൾ തമ്മിലുള്ള മാറ്റങ്ങൾ",
        metricLabel: "കൈമാറ്റങ്ങൾ",
      },
      AssetAcquisition: {
        name: "അസറ്റ് ഏറ്റെടുക്കൽ",
        purpose: "വാങ്ങലും മൂലധനവൽക്കരണവും",
        subLabel: "PO, GST & മൂലധനവൽക്കരണം",
        metricLabel: "മൂലധന മൂല്യം",
      },
      AssetDepreciation: {
        name: "മൂല്യത്തകർച്ചയും അമോർട്ടൈസേഷനും",
        purpose: "ദൃശ്യ മൂല്യത്തകർച്ചയും അദൃശ്യ അമോർട്ടൈസേഷനും",
        subLabel: "FY 2026-27 രേഖപ്പെടുത്തിയവ",
        metricLabel: "മൂല്യത്തകർച്ച & അമോർട്ടൈസേഷൻ",
      },
      DepreciationSchedule: {
        name: "മൂല്യത്തകർച്ച & അമോർട്ടൈസേഷൻ പട്ടിക",
        purpose: "ഭാവി മൂല്യത്തകർച്ച & അമോർട്ടൈസേഷൻ പട്ടിക",
        subLabel: "വരാനിരിക്കുന്ന വർഷ പ്രവചനങ്ങൾ",
        metricLabel: "പ്രതീക്ഷിത തുക",
      },
      AssetMaintenance: {
        name: "അസറ്റ് അറ്റകുറ്റപ്പണി",
        purpose: "അറ്റകുറ്റപ്പണി രേഖകൾ",
        subLabel: "പ്രതിരോധ, AMC & കാലിബ്രേഷൻ",
        metricLabel: "അറ്റകുറ്റപ്പണി ചെലവ്",
      },
      MaintenanceWorkOrder: {
        name: "അറ്റകുറ്റപ്പണി വർക്ക് ഓർഡർ",
        purpose: "റിപ്പയർ വർക്ക് ഓർഡറുകൾ",
        subLabel: "തുറന്ന & സജീവ ടിക്കറ്റുകൾ",
        metricLabel: "വർക്ക് ഓർഡറുകൾ",
      },
      AssetVerification: {
        name: "അസറ്റ് പരിശോധന",
        purpose: "ഭൗതിക പരിശോധന",
        subLabel: "QR/ബാർകോഡ് ഫ്ലോർ ഓഡിറ്റ്",
        metricLabel: "പരിശോധനകൾ",
      },
      AssetDisposal: {
        name: "അസറ്റ് വിനിയോഗം",
        purpose: "വിനിയോഗ ഇടപാടുകൾ",
        subLabel: "സ്ക്രാപ്പ്, ലേലം & എഴുതിത്തള്ളൽ",
        metricLabel: "വിനിയോഗ വരുമാനം",
      },
      AssetDocuments: {
        name: "അസറ്റ് രേഖകൾ",
        purpose: "ഇൻവോയ്സ്, വാറന്റി & രേഖകൾ",
        subLabel: "GST ഇൻവോയ്സ്, വാറന്റി & സർട്ടിഫിക്കറ്റ്",
        metricLabel: "രേഖകൾ",
      },
      AssetInsurance: {
        name: "അസറ്റ് ഇൻഷുറൻസ്",
        purpose: "ഇൻഷുറൻസ് വിവരങ്ങൾ",
        subLabel: "വ്യാവസായിക ഫയർ & മെഷിനറി പോളിസികൾ",
        metricLabel: "ഇൻഷുറൻസ് തുക",
      },
      AssetApproval: {
        name: "അസറ്റ് അംഗീകാരം",
        purpose: "അംഗീകാര വർക്ക്‌ഫ്ലോ",
        subLabel: "CapEx, മാറ്റം & വിനിയോഗ അനുമതികൾ",
        metricLabel: "അംഗീകാരങ്ങൾ",
      },
      AssetAuditLog: {
        name: "അസറ്റ് ഓഡിറ്റ് ലോഗ്",
        purpose: "മാറ്റ ചരിത്രം",
        subLabel: "എല്ലാ മാറ്റങ്ങളുടെയും സ്ഥിരമായ രേഖ",
        metricLabel: "ഓഡിറ്റ് സംഭവങ്ങൾ",
      },
    },
  },
};

export function getTranslations(lang: LanguageCode): TranslationDict {
  return DICTIONARIES[lang] ?? DICTIONARIES.en;
}
