const SCRIPT_URL = "https://script.google.com/macros/s/AKfycbzrBYZ4uyPGltKT4YOgrqTEk1o1IJH7sGJ0V1IfER0sMBSV4MS5M51L8Es2cSvxv-Xf/exec";
    const translations = {
      hi: {
        tagline: "गाँव का बाजार, अब आपके द्वार!",
        searchPlaceholder: "राशन, ताजी सब्जी या दवाई खोजें...",
        pageTitle: "ग्राहक सर्वे",
        pageSubtitle: "Apna Hatiya होम डिलीवरी",
        stepBadge: "स्टेप 1/1",
        backLabel: "पिछले पृष्ठ पर जाएँ",
        formIntro: "अपने गाँव में होम डिलीवरी के लिए अपनी जरूरत बताएं। यह सर्वे है, ऑर्डर की पुष्टि नहीं।",
        nameLabel: "ग्राहक का नाम",
        namePlaceholder: "अपना पूरा नाम दर्ज करें",
        mobileLabel: "व्हाट्सएप मोबाइल नंबर",
        mobilePlaceholder: "10 अंकों का नंबर दर्ज करें",
        areaLabel: "गाँव / क्षेत्र का नाम",
        areaPlaceholder: "अपने गाँव या क्षेत्र का नाम दर्ज करें",
        productsLabel: "आपको किस सामान की जरूरत है?",
        productsHint: "कम से कम एक विकल्प चुनें। एक से अधिक भी चुन सकते हैं।",
        ration: "राशन / किराना",
        produce: "सब्जियां / फल",
        medicines: "दवाइयां",
        privacyNote: "सबमिट करने पर आपका नाम, मोबाइल, क्षेत्र और जरूरतों का विवरण सेवा की योजना और संपर्क के लिए Google Drive में PDF के रूप में सुरक्षित होगा।",
        submitButton: "सर्वे सबमिट करें",
        loadingButton: "सबमिट हो रहा है...",
        success: "धन्यवाद! आपका सर्वे और उसकी PDF सफलतापूर्वक सुरक्षित हो गए हैं।",
        duplicate: "इस मोबाइल नंबर से पहले ही सर्वे या पंजीकरण हो चुका है। कृपया हमारी टीम के संपर्क का इंतजार करें।",
        error: "सर्वे जमा होने की पुष्टि नहीं हुई। आपका विवरण यहाँ बना हुआ है। सहायता के लिए contact@apnahatiya.in पर संपर्क करें।",
        requiredText: "कृपया यह विवरण भरें।",
        productsRequired: "कृपया कम से कम एक सामान चुनें।",
        footerAddr: "📍 मुख्य बाजार, शंभूगंज, जिला बांका, बिहार - 813211",
        navAbout: "हमारे बारे में (About)",
        copyrightText: "© 2026 Apna Hatiya. All Rights Reserved. • शंभूगंज, बांका",
        offerTerms: "₹100 कूपन न्यूनतम ₹499 के पहले ऑर्डर पर मान्य है।"
      },
      en: {
        tagline: "Village Market, Now at Your Doorstep!",
        searchPlaceholder: "Search ration, fresh vegetables or medicines...",
        pageTitle: "Customer Survey",
        pageSubtitle: "Apna Hatiya Home Delivery",
        stepBadge: "Step 1/1",
        backLabel: "Go to previous page",
        formIntro: "Tell us what you need delivered to your village. This is a survey, not an order confirmation.",
        nameLabel: "Customer Name",
        namePlaceholder: "Enter your full name",
        mobileLabel: "WhatsApp Mobile Number",
        mobilePlaceholder: "Enter your 10-digit number",
        areaLabel: "Village / Area",
        areaPlaceholder: "Enter your village or area",
        productsLabel: "Which products do you need?",
        productsHint: "Select at least one. You can choose multiple options.",
        ration: "Ration / Groceries",
        produce: "Vegetables / Fruits",
        medicines: "Medicines",
        privacyNote: "Submitting stores your name, mobile, area and product needs as a PDF in Google Drive for service planning and contacting you.",
        submitButton: "Submit Survey",
        loadingButton: "Submitting...",
        success: "Thank you! Your survey and its PDF have been saved successfully.",
        duplicate: "A survey or registration already exists for this mobile number. Please wait for our team to contact you.",
        error: "We could not confirm submission. Your details are still here. Contact contact@apnahatiya.in for assistance.",
        requiredText: "Please enter this information.",
        productsRequired: "Please select at least one product.",
        footerAddr: "📍 Main Market, Shambhuganj, Dist. Banka, Bihar - 813211",
        navAbout: "About Us",
        copyrightText: "© 2026 Apna Hatiya. All Rights Reserved. • Shambhuganj, Banka",
        offerTerms: "The ₹100 coupon is valid on your first order of ₹499 or above."
      }
    };

    const form = document.getElementById("customer-survey-form");
    const fields = document.getElementById("survey-fields");
    const submitButton = document.getElementById("submit-button");
    const message = document.getElementById("form-message");
    const productInputs = Array.from(form.querySelectorAll("input[name='products']"));
    let currentLang = "hi";
    let feedback = "";

    function validateFields() {
      ["customer-name", "customer-area"].forEach((id) => {
        const input = document.getElementById(id);
        input.setCustomValidity(input.value.trim() ? "" : translations[currentLang].requiredText);
      });
      productInputs[0].setCustomValidity(
        productInputs.some((input) => input.checked) ? "" : translations[currentLang].productsRequired
      );
    }

    function renderState() {
      document.getElementById("submit-label").textContent =
        translations[currentLang][submitButton.disabled ? "loadingButton" : "submitButton"];
      message.className = "form-message" + (feedback ? " " + feedback : "");
      message.textContent = feedback ? translations[currentLang][feedback] : "";
    }

    function setLang(lang) {
      currentLang = lang;
      document.documentElement.lang = lang;
      document.title = translations[lang].pageTitle + " | Apna Hatiya";
      ["hi", "en"].forEach((language) => {
        document.getElementById("btn-" + language).classList.toggle("active", language === lang);
      });
      document.querySelectorAll("[data-i18n]").forEach((element) => {
        element.textContent = translations[lang][element.getAttribute("data-i18n")];
      });
      document.querySelectorAll("[data-placeholder]").forEach((element) => {
        element.placeholder = translations[lang][element.getAttribute("data-placeholder")];
      });
      document.querySelector(".back-button").setAttribute("aria-label", translations[lang].backLabel);
      validateFields();
      renderState();
    }

    function goBack() {
      if (window.history.length > 1) {
        window.history.back();
      } else {
        window.location.href = "../index.html#customer-offer";
      }
    }

    form.addEventListener("input", validateFields);
    form.addEventListener("change", validateFields);
    validateFields();

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      if (submitButton.disabled) return;
      validateFields();
      if (!form.reportValidity()) return;

      const payload = {
        name: document.getElementById("customer-name").value.trim(),
        mobile: document.getElementById("customer-mobile").value.trim(),
        area: document.getElementById("customer-area").value.trim(),
        products: productInputs.filter((input) => input.checked).map((input) => input.value)
      };
      feedback = "";
      fields.disabled = true;
      submitButton.disabled = true;
      submitButton.classList.add("is-loading");
      submitButton.setAttribute("aria-busy", "true");
      renderState();

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 45000);
      try {
        const response = await fetch(SCRIPT_URL, {
          method: "POST",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify(payload),
          signal: controller.signal
        });
        if (!response.ok) throw new Error("Survey service HTTP error: " + response.status);
        const result = await response.json();
        if (result && result.status === "duplicate") {
          feedback = "duplicate";
          return;
        }
        if (!result || result.status !== "success") {
          throw new Error("Survey service did not confirm PDF creation.");
        }
        const pdfUrl = new URL(result.pdfUrl || result.fileUrl);
        if (pdfUrl.protocol !== "https:" || pdfUrl.hostname !== "drive.google.com") {
          throw new Error("Survey service returned an invalid PDF URL.");
        }
        form.reset();
        feedback = "success";
      } catch (error) {
        console.error("Customer survey submission failed:", error);
        feedback = "error";
      } finally {
        clearTimeout(timeout);
        fields.disabled = false;
        submitButton.disabled = false;
        submitButton.classList.remove("is-loading");
        submitButton.removeAttribute("aria-busy");
        validateFields();
        renderState();
      }
    });
