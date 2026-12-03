const SCRIPT_URL = "https://script.google.com/macros/s/AKfycbxR73pybHiteF9ZkjcMWbXubpnotwtEs1FCRnb6ztvRdnhm1s7C64Db7aAkaC1FG5VViA/exec";
    const formTranslations = {
      hi: {
        tagline: "गाँव का बाजार, अब आपके द्वार!",
        searchPlaceholder: "राशन, ताजी सब्जी या दवाई खोजें...",
        pageTitle: "नया पार्टनर रजिस्ट्रेशन",
        pageSubtitle: "Apna Hatiya आपूर्ति नेटवर्क",
        stepBadge: "स्टेप 1/1",
        backAriaLabel: "पिछले पृष्ठ पर जाएँ",
        formIntro: "अपना विवरण भरें। हमारी टीम जल्द ही आपसे संपर्क करेगी।",
        nameLabel: "दुकानदार / संचालक का नाम",
        namePlaceholder: "अपना पूरा नाम दर्ज करें",
        mobileLabel: "व्हाट्सएप मोबाइल नंबर",
        mobilePlaceholder: "10 अंकों का नंबर दर्ज करें",
        businessLabel: "दुकान या गोदाम का प्रकार",
        businessGrocery: "किराना / राशन दुकान",
        businessProduce: "सब्जी / फल दुकान",
        businessMedical: "मेडिकल स्टोर",
        businessWholesale: "थोक विक्रेता",
        businessWarehouse: "गोदाम / मिनी-वेयरहाउस",
        businessOther: "अन्य",
        areaLabel: "संचालन का मुख्य क्षेत्र / ब्लॉक",
        areaMarket: "शंभूगंज बाजार",
        areaAsarganj: "असरगंज",
        areaTarapur: "तारापुर",
        areaAmarpur: "अमरपुर",
        areaSultanganj: "सुल्तानगंज",
        areaKhesar: "खेसर",
        areaBanka: "बांका",
        declarationLabel: "मैं प्रमाणित करता हूँ कि मेरे पास वैध व्यावसायिक स्थान / गोदाम उपलब्ध है और विवरण सही है।",
        submitButton: "आवेदन पत्र सबमिट करें",
        loadingButton: "सबमिट हो रहा है...",
        footerAddr: "📍 मुख्य बाजार, शंभूगंज, जिला बांका, बिहार - 813211",
        navAbout: "हमारे बारे में (About)",
        copyrightText: "© 2026 Apna Hatiya. All Rights Reserved. • शंभूगंज, बांका",
        successMessage: "आपका आवेदन सफलतापूर्वक जमा हो गया है। हमारी टीम जल्द ही आपसे संपर्क करेगी।",
        duplicateMessage: "इस मोबाइल नंबर से पहले ही पंजीकरण हो चुका है। कृपया हमारी टीम के संपर्क का इंतजार करें।",
        errorMessage: "आवेदन जमा नहीं हो सका। कृपया अपना इंटरनेट कनेक्शन जाँचकर फिर से प्रयास करें।"
      },
      en: {
        tagline: "Village Market, Now at Your Doorstep!",
        searchPlaceholder: "Search ration, fresh vegetables or medicines...",
        pageTitle: "New Partner Registration",
        pageSubtitle: "Apna Hatiya Supply Network",
        stepBadge: "Step 1/1",
        backAriaLabel: "Go to previous page",
        formIntro: "Share your details. Our team will contact you soon.",
        nameLabel: "Shopkeeper / Operator Name",
        namePlaceholder: "Enter your full name",
        mobileLabel: "WhatsApp Mobile Number",
        mobilePlaceholder: "Enter your 10-digit number",
        businessLabel: "Shop or Warehouse Type",
        businessGrocery: "Grocery / Ration Shop",
        businessProduce: "Vegetable / Fruit Shop",
        businessMedical: "Medical Store",
        businessWholesale: "Wholesaler",
        businessWarehouse: "Warehouse / Mini-warehouse",
        businessOther: "Other",
        areaLabel: "Main Area / Block of Operation",
        areaMarket: "Shambhuganj Bazar",
        areaAsarganj: "Asarganj",
        areaTarapur: "Tarapur",
        areaAmarpur: "Amarpur",
        areaSultanganj: "Sultanganj",
        areaKhesar: "Khesar",
        areaBanka: "Banka",
        declarationLabel: "I confirm that I have a valid business premises / warehouse and that the information is correct.",
        submitButton: "Submit Application",
        loadingButton: "Submitting...",
        footerAddr: "📍 Main Market, Shambhuganj, Dist. Banka, Bihar - 813211",
        navAbout: "About Us",
        copyrightText: "© 2026 Apna Hatiya. All Rights Reserved. • Shambhuganj, Banka",
        successMessage: "Your application was submitted successfully. Our team will contact you soon.",
        duplicateMessage: "This mobile number is already registered. Please wait for our team to contact you.",
        errorMessage: "Your application could not be submitted. Check your internet connection and try again."
      }
    };

    let currentLang = "hi";
    let activeFeedback = null;

    function setLang(lang) {
      currentLang = lang;
      document.documentElement.lang = lang;
      document.getElementById("btn-hi").classList.toggle("active", lang === "hi");
      document.getElementById("btn-en").classList.toggle("active", lang === "en");

      document.querySelectorAll("[data-i18n]").forEach((element) => {
        const key = element.getAttribute("data-i18n");
        if (formTranslations[lang][key]) {
          element.textContent = formTranslations[lang][key];
        }
      });

      document.querySelectorAll("[data-i18n-placeholder]").forEach((element) => {
        const key = element.getAttribute("data-i18n-placeholder");
        if (formTranslations[lang][key]) {
          element.setAttribute("placeholder", formTranslations[lang][key]);
        }
      });

      document.querySelectorAll("[data-i18n-aria-label]").forEach((element) => {
        const key = element.getAttribute("data-i18n-aria-label");
        if (formTranslations[lang][key]) {
          element.setAttribute("aria-label", formTranslations[lang][key]);
        }
      });

      const submitLabel = document.querySelector("#submit-button [data-i18n='submitButton']");
      if (document.getElementById("submit-button").disabled) {
        submitLabel.textContent = formTranslations[lang].loadingButton;
      }

      if (activeFeedback) {
        showMessage(activeFeedback.type, activeFeedback.receiptUrl);
      }
    }

    function goBack() {
      if (window.history.length > 1) {
        window.history.back();
      } else {
        window.location.href = "../index.html";
      }
    }

    function openModal(id) {
      document.getElementById(id).classList.add("open");
    }

    function closeModal(id) {
      document.getElementById(id).classList.remove("open");
    }

    function bgClose(event, id) {
      if (event.target.id === id) {
        closeModal(id);
      }
    }

    function showMessage(type, receiptUrl) {
      const container = document.getElementById("form-message");
      container.className = "form-message visible " + type;
      const messageKey = type === "success"
        ? "successMessage"
        : type === "duplicate" ? "duplicateMessage" : "errorMessage";
      container.textContent = formTranslations[currentLang][messageKey];

      if (receiptUrl) {
        const receiptLink = document.createElement("a");
        receiptLink.className = "receipt-link";
        receiptLink.href = receiptUrl;
        receiptLink.target = "_blank";
        receiptLink.rel = "noopener";
        receiptLink.textContent = currentLang === "hi" ? "रसीद देखें" : "View receipt";
        container.appendChild(document.createElement("br"));
        container.appendChild(receiptLink);
      }

      activeFeedback = { type: type, receiptUrl: receiptUrl || "" };
    }

    document.getElementById("partner-registration-form").addEventListener("submit", async (event) => {
      event.preventDefault();

      const form = event.currentTarget;
      const submitButton = document.getElementById("submit-button");
      const submitLabel = submitButton.querySelector("[data-i18n='submitButton']");
      const messageContainer = document.getElementById("form-message");
      const payload = {
        name: document.getElementById("partner-name").value.trim(),
        mobile: document.getElementById("partner-mobile").value.trim(),
        businessType: document.getElementById("business-type").value,
        area: document.getElementById("operation-area").value,
        declaration: document.getElementById("declaration").checked
      };

      messageContainer.className = "form-message";
      messageContainer.textContent = "";
      activeFeedback = null;
      submitButton.disabled = true;
      submitButton.classList.add("is-loading");
      submitButton.setAttribute("aria-busy", "true");
      submitLabel.textContent = formTranslations[currentLang].loadingButton;

      try {
        const response = await fetch(SCRIPT_URL, {
          method: "POST",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify(payload)
        });

        if (!response.ok) {
          throw new Error("The registration service returned an error.");
        }

        const result = await response.json();
        if (result.status === "duplicate") {
          showMessage("duplicate");
          return;
        }
        if (result.status !== "success") {
          throw new Error(result.message || "The registration service could not save the application.");
        }

        let receiptUrl = "";
        if (typeof result.fileUrl === "string") {
          const parsedUrl = new URL(result.fileUrl);
          if (parsedUrl.protocol === "https:" && parsedUrl.hostname === "drive.google.com") {
            receiptUrl = parsedUrl.href;
          }
        }

        form.reset();
        showMessage("success", receiptUrl);
      } catch (error) {
        console.error("Partner registration submission failed:", error);
        showMessage("error");
      } finally {
        submitButton.disabled = false;
        submitButton.classList.remove("is-loading");
        submitButton.removeAttribute("aria-busy");
        submitLabel.textContent = formTranslations[currentLang].submitButton;
      }
    });
