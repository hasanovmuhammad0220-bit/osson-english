using System;
using TMPro;
using UnityEngine;
using UnityEngine.EventSystems;
using UnityEngine.UI;

/// <summary>Ekrandagi yozuv va tugmalar: jonlar, ball, inglizcha so'z, boshlash va tugash oynalari. Hammasi o'zbekcha.</summary>
public class Hud : MonoBehaviour
{
    static readonly Color Navy = World.Hex("16264A"), Muted = World.Hex("5A6A8A"), Brand = World.Hex("2563EB"), Good = World.Hex("16A34A"), Bad = World.Hex("DC2626"), Amber = World.Hex("FFB020"), Red = World.Hex("FF4D5E");

    TMP_FontAsset font;
    Sprite round, soft, heart, speaker, speakerOff;
    CanvasScaler scaler;
    RectTransform card, toast, panel, menu, bar;
    CanvasGroup toastGroup, panelGroup, gameGroup;
    TextMeshProUGUI word, score, streak, toastTitle, toastText, title, body, best, button;
    Image toastBack, soundIcon;
    RectTransform streakChip, scoreBox;
    readonly Image[] hearts = new Image[3];
    float toastTime = 99, toastLength, cardTime = 99, scoreTime = 99, heartTime = 99, panelTime, shownScore, realScore;
    int brokenHeart = -1;
    bool panelOpen;
    Action onButton;

    public void Create(TMP_FontAsset f, Action<bool> onMute, bool muted)
    {
        font = f;
        round = RoundSprite(64, 30, 1.2f);
        soft = RoundSprite(96, 34, 26);
        heart = Draw(96, HeartShape);
        speaker = Draw(96, p => Mathf.Min(SpeakerShape(p), Mathf.Min(Arc(p, 0.34f), Arc(p, 0.60f))));
        speakerOff = Draw(96, p => Mathf.Min(SpeakerShape(p), Mathf.Min(Line(p, new Vector2(0.30f, 0.25f), new Vector2(0.75f, -0.25f)), Line(p, new Vector2(0.30f, -0.25f), new Vector2(0.75f, 0.25f)))));

        var canvas = gameObject.AddComponent<Canvas>();
        canvas.renderMode = RenderMode.ScreenSpaceOverlay;
        scaler = gameObject.AddComponent<CanvasScaler>();
        scaler.uiScaleMode = CanvasScaler.ScaleMode.ScaleWithScreenSize;
        gameObject.AddComponent<GraphicRaycaster>();
        var es = new GameObject("EventSystem");
        es.AddComponent<EventSystem>();
        es.AddComponent<StandaloneInputModule>();

        var game = Box("O'yin", transform, Vector2.zero, Vector2.one, Vector2.zero, Vector2.zero);
        gameGroup = game.gameObject.AddComponent<CanvasGroup>();
        gameGroup.blocksRaycasts = false;

        // Yuqori qator: jonlar va ball
        bar = Box("Yuqori", game, new Vector2(0, 1), Vector2.one, new Vector2(0, -52), new Vector2(0, 72));
        var lives = Pill("Jonlar", bar, new Vector2(0, 0.5f), new Vector2(118, 0), new Vector2(188, 66), Color.white);
        for (int i = 0; i < 3; i++)
        {
            hearts[i] = Picture("Jon", lives, heart, new Vector2((i - 1) * 54, 0), 46, Red);
        }
        scoreBox = Pill("Ball", bar, new Vector2(1, 0.5f), new Vector2(-186, 0), new Vector2(190, 66), Color.white);
        score = Text("Matn", scoreBox, 34, Navy, FontStyles.Bold);
        streakChip = Pill("Ketma-ket", bar, new Vector2(1, 0.5f), new Vector2(-186, -66), new Vector2(190, 46), Amber);
        streak = Text("Matn", streakChip, 24, Navy, FontStyles.Bold);

        var mute = Pill("Ovoz", transform, Vector2.one, new Vector2(-52, -52), new Vector2(66, 66), Color.white);
        soundIcon = Picture("Belgi", mute, muted ? speakerOff : speaker, Vector2.zero, 44, Navy);
        MakeButton(mute, () =>
        {
            muted = !muted;
            soundIcon.sprite = muted ? speakerOff : speaker;
            onMute(muted);
        });

        // Pastdagi inglizcha so'z
        card = Pill("So'z", game, new Vector2(0.5f, 0), new Vector2(0, 100), new Vector2(560, 148), Color.white, 1f, World.Hex("BFD3FF"));
        var hint = Text("Savol", card, 24, Muted, FontStyles.Normal);
        hint.rectTransform.offsetMin = new Vector2(20, 98);
        hint.rectTransform.offsetMax = new Vector2(-20, -10);
        hint.text = "Shu so'zni toping";
        word = Text("Inglizcha", card, 66, Brand, FontStyles.Bold);
        word.rectTransform.offsetMin = new Vector2(28, 14);
        word.rectTransform.offsetMax = new Vector2(-28, -46);
        word.enableAutoSizing = true;
        word.fontSizeMin = 18;
        word.fontSizeMax = 66;
        word.textWrappingMode = TextWrappingModes.NoWrap;

        // To'g'ri / noto'g'ri xabari
        toast = Pill("Xabar", game, new Vector2(0.5f, 1), new Vector2(0, -210), new Vector2(520, 120), Good, 1f);
        toastBack = toast.Find("Fon").GetComponent<Image>();
        toastGroup = toast.gameObject.AddComponent<CanvasGroup>();
        toastTitle = Text("Sarlavha", toast, 44, Color.white, FontStyles.Bold);
        toastText = Text("Izoh", toast, 28, Color.white, FontStyles.Bold);
        toastText.enableAutoSizing = true;
        toastText.fontSizeMin = 18;
        toastText.fontSizeMax = 28;

        // Boshlash va tugash oynasi
        panel = Box("Oyna", transform, Vector2.zero, Vector2.one, Vector2.zero, Vector2.zero);
        panelGroup = panel.gameObject.AddComponent<CanvasGroup>();
        var dim = panel.gameObject.AddComponent<Image>();
        dim.color = new Color(0.07f, 0.16f, 0.36f, 0.34f);
        menu = Pill("Karta", panel, new Vector2(0.5f, 0.5f), Vector2.zero, new Vector2(600, 500), Color.white, 1f, World.Hex("BFD3FF"));
        title = Text("Sarlavha", menu, 52, Navy, FontStyles.Bold);
        Place(title, 0.72f, 0.94f);
        title.enableAutoSizing = true;
        title.fontSizeMin = 30;
        title.fontSizeMax = 54;
        body = Text("Matn", menu, 30, Muted, FontStyles.Normal);
        Place(body, 0.40f, 0.72f);
        best = Text("Natija", menu, 28, Good, FontStyles.Bold);
        Place(best, 0.28f, 0.40f);
        var b = Pill("Tugma", menu, new Vector2(0.5f, 0), new Vector2(0, 84), new Vector2(380, 92), Brand, 0, World.Hex("1B45B4"));
        button = Text("Matn", b, 36, Color.white, FontStyles.Bold);
        MakeButton(b, () => onButton?.Invoke());

        toastGroup.alpha = 0;
        Fit(false);
    }

    public void Fit(bool portrait)
    {
        scaler.referenceResolution = portrait ? new Vector2(720, 1280) : new Vector2(1280, 720);
        scaler.matchWidthOrHeight = portrait ? 0 : 1;
        card.anchoredPosition = new Vector2(0, portrait ? 118 : 92);
        card.sizeDelta = portrait ? new Vector2(620, 160) : new Vector2(560, 136);
        toast.anchoredPosition = new Vector2(0, portrait ? -250 : -128);
    }

    // ---- O'yin holatini ko'rsatish ----

    public void ShowGame(bool on) => gameGroup.alpha = on ? 1 : 0;

    public void SetWord(string en) { word.text = en; cardTime = 0; }

    public void SetScore(int value, bool instantly = false)
    {
        realScore = value;
        if (instantly) shownScore = value; else scoreTime = 0;
    }

    public void SetStreak(int n)
    {
        streakChip.gameObject.SetActive(n >= 2);
        streak.text = "Ketma-ket: " + n;
    }

    public void SetLives(int n)
    {
        for (int i = 0; i < 3; i++) hearts[i].color = i < n ? Red : World.Hex("D5DCEA");
        brokenHeart = n < 3 ? n : -1;
        heartTime = 0;
    }

    public void Toast(bool good, string head, string text, float length)
    {
        toastBack.color = good ? Good : Bad;
        bool two = !string.IsNullOrEmpty(text);
        toastTitle.text = head;
        toastText.text = text;
        Place(toastTitle, two ? 0.42f : 0f, two ? 0.98f : 1f);
        Place(toastText, 0.06f, 0.46f);
        toast.sizeDelta = new Vector2(two ? 600 : 360, two ? 128 : 92);
        toastTime = 0;
        toastLength = length;
    }

    public void ShowPanel(string head, string text, string result, string buttonText, Action action)
    {
        title.text = head;
        body.text = text;
        best.text = result;
        button.text = buttonText;
        button.transform.parent.gameObject.SetActive(action != null);
        onButton = action;
        panelOpen = true;
        panelTime = 0;
        panel.gameObject.SetActive(true);
    }

    public void HidePanel() { panelOpen = false; onButton = null; panelGroup.blocksRaycasts = false; }

    void Update()
    {
        float dt = Time.deltaTime;
        toastTime += dt; cardTime += dt; scoreTime += dt; heartTime += dt; panelTime += dt;

        float inT = Mathf.Clamp01(toastTime / 0.28f), outT = Mathf.Clamp01((toastTime - toastLength) / 0.2f);
        toastGroup.alpha = Mathf.Min(1, inT * 2) * (1 - outT);
        toast.localScale = Vector3.one * Mathf.LerpUnclamped(0.6f, 1, Back(inT));
        card.localScale = Vector3.one * Mathf.LerpUnclamped(0.82f, 1, Back(Mathf.Clamp01(cardTime / 0.35f)));
        scoreBox.localScale = Vector3.one * (1 + 0.06f * Mathf.Sin(Mathf.Clamp01(scoreTime / 0.3f) * Mathf.PI));
        for (int i = 0; i < 3; i++)
            hearts[i].rectTransform.localScale = Vector3.one * (i == brokenHeart ? 1 + 0.5f * Mathf.Sin(Mathf.Clamp01(heartTime / 0.4f) * Mathf.PI) : 1);

        shownScore = Mathf.MoveTowards(shownScore, realScore, dt * Mathf.Max(30, Mathf.Abs(realScore - shownScore) * 6));
        score.text = "Ball: " + Mathf.RoundToInt(shownScore);

        float target = panelOpen ? 1 : 0;
        panelGroup.alpha = Mathf.MoveTowards(panelGroup.alpha, target, dt * 5);
        panelGroup.blocksRaycasts = panelOpen;
        menu.localScale = Vector3.one * (panelOpen ? Mathf.LerpUnclamped(0.8f, 1, Back(Mathf.Clamp01(panelTime / 0.4f))) : 1);
        if (!panelOpen && panelGroup.alpha <= 0) panel.gameObject.SetActive(false);
    }

    static float Back(float t) { t -= 1; return 1 + t * t * (2.7f * t + 1.7f); }

    // ---- Yordamchilar ----

    static void Place(TextMeshProUGUI t, float from, float to)
    {
        var r = t.rectTransform;
        r.anchorMin = new Vector2(0, from);
        r.anchorMax = new Vector2(1, to);
        r.offsetMin = new Vector2(36, 0);
        r.offsetMax = new Vector2(-36, 0);
    }

    static RectTransform Box(string name, Transform parent, Vector2 min, Vector2 max, Vector2 pos, Vector2 size)
    {
        var r = new GameObject(name).AddComponent<RectTransform>();
        r.SetParent(parent, false);
        r.anchorMin = min;
        r.anchorMax = max;
        r.sizeDelta = size;
        r.anchoredPosition = pos;
        return r;
    }

    /// <summary>Yumaloq burchakli, yumshoq soyali quti. radius: 2 — to'liq dumaloq, 1 — yumaloqroq karta.</summary>
    RectTransform Pill(string name, Transform parent, Vector2 anchor, Vector2 pos, Vector2 size, Color c, float radius = 0, Color? lip = null)
    {
        var r = Box(name, parent, anchor, anchor, pos, size);
        var sh = Box("Soya", r, Vector2.zero, Vector2.one, new Vector2(0, -7), new Vector2(44, 44)).gameObject.AddComponent<Image>();
        sh.sprite = soft;
        sh.type = Image.Type.Sliced;
        sh.color = new Color(0.08f, 0.18f, 0.42f, 0.30f);
        sh.raycastTarget = false;
        if (lip != null) // pastki qalin chet: tugma va karta bo'rtib turadi
        {
            var l = Box("Chet", r, Vector2.zero, Vector2.one, new Vector2(0, -9), Vector2.zero).gameObject.AddComponent<Image>();
            l.sprite = round;
            l.type = Image.Type.Sliced;
            l.color = lip.Value;
            l.raycastTarget = false;
            if (radius == 0) l.pixelsPerUnitMultiplier = 60f / Mathf.Min(size.x, size.y);
        }
        var im = Box("Fon", r, Vector2.zero, Vector2.one, Vector2.zero, Vector2.zero).gameObject.AddComponent<Image>();
        im.sprite = round;
        im.type = Image.Type.Sliced;
        im.color = c;
        im.raycastTarget = false;
        if (radius == 0) im.pixelsPerUnitMultiplier = 60f / Mathf.Min(size.x, size.y); // to'liq dumaloq chetlar
        return r;
    }

    Image Picture(string name, Transform parent, Sprite s, Vector2 pos, float size, Color c)
    {
        var im = Box(name, parent, Vector2.one * 0.5f, Vector2.one * 0.5f, pos, Vector2.one * size).gameObject.AddComponent<Image>();
        im.sprite = s;
        im.color = c;
        im.raycastTarget = false;
        return im;
    }

    TextMeshProUGUI Text(string name, Transform parent, float size, Color c, FontStyles style)
    {
        var t = Box(name, parent, Vector2.zero, Vector2.one, Vector2.zero, Vector2.zero).gameObject.AddComponent<TextMeshProUGUI>();
        t.font = font;
        t.fontSize = size;
        t.color = c;
        t.fontStyle = style;
        t.alignment = TextAlignmentOptions.Center;
        t.raycastTarget = false;
        return t;
    }

    void MakeButton(RectTransform r, Action action)
    {
        var im = r.Find("Fon").GetComponent<Image>();
        im.raycastTarget = true;
        var b = r.gameObject.AddComponent<Button>();
        b.targetGraphic = im;
        b.navigation = new Navigation { mode = Navigation.Mode.None };
        var colors = b.colors;
        colors.highlightedColor = new Color(0.93f, 0.96f, 1f);
        colors.pressedColor = new Color(0.8f, 0.85f, 0.95f);
        colors.selectedColor = Color.white;
        b.colors = colors;
        b.onClick.AddListener(() => action());
    }

    // ---- Kod bilan chizilgan belgilar (rasm fayllari yo'q) ----

    static Sprite RoundSprite(int size, float radius, float blur)
    {
        var tex = NewTexture(size);
        var px = new Color32[size * size];
        float half = size * 0.5f, inner = half - (blur > 2 ? blur * 0.5f : 1);
        for (int y = 0; y < size; y++)
            for (int x = 0; x < size; x++)
            {
                var q = new Vector2(Mathf.Abs(x + 0.5f - half) - (inner - radius), Mathf.Abs(y + 0.5f - half) - (inner - radius));
                float d = new Vector2(Mathf.Max(q.x, 0), Mathf.Max(q.y, 0)).magnitude + Mathf.Min(Mathf.Max(q.x, q.y), 0) - radius;
                float a = Mathf.SmoothStep(1, 0, Mathf.Clamp01(d / blur + 0.5f));
                px[y * size + x] = new Color32(255, 255, 255, (byte)(a * 255));
            }
        tex.SetPixels32(px);
        tex.Apply(false, true);
        float b = half - 1;
        return Sprite.Create(tex, new Rect(0, 0, size, size), Vector2.one * 0.5f, 100, 0, SpriteMeshType.FullRect, new Vector4(b, b, b, b));
    }

    static Texture2D NewTexture(int size) => new Texture2D(size, size, TextureFormat.RGBA32, false) { wrapMode = TextureWrapMode.Clamp, filterMode = FilterMode.Bilinear };

    /// <summary>Shakl funksiyasi (-1..1 maydonda) manfiy joylarini oq rang bilan chizadi.</summary>
    static Sprite Draw(int size, Func<Vector2, float> shape)
    {
        var tex = NewTexture(size);
        var px = new Color32[size * size];
        for (int y = 0; y < size; y++)
            for (int x = 0; x < size; x++)
            {
                var p = new Vector2((x + 0.5f) / size * 2 - 1, (y + 0.5f) / size * 2 - 1);
                px[y * size + x] = new Color32(255, 255, 255, (byte)(Mathf.Clamp01(0.5f - shape(p) * size * 0.5f / 1.5f) * 255));
            }
        tex.SetPixels32(px);
        tex.Apply(false, true);
        return Sprite.Create(tex, new Rect(0, 0, size, size), Vector2.one * 0.5f, 100, 0, SpriteMeshType.FullRect);
    }

    static float HeartShape(Vector2 p)
    {
        p = new Vector2(Mathf.Abs(p.x), p.y * 0.98f + 0.62f) / 1.32f;
        if (p.x + p.y > 1) return ((p - new Vector2(0.25f, 0.75f)).magnitude - 0.35355f) * 1.32f;
        float a = (p - new Vector2(0, 1)).sqrMagnitude;
        float m = 0.5f * Mathf.Max(p.x + p.y, 0);
        float b = (p - new Vector2(m, m)).sqrMagnitude;
        return Mathf.Sqrt(Mathf.Min(a, b)) * Mathf.Sign(p.x - p.y) * 1.32f;
    }

    static float SpeakerShape(Vector2 p)
    {
        float box = Mathf.Max(Mathf.Abs(p.x + 0.58f) - 0.20f, Mathf.Abs(p.y) - 0.22f);
        float cone = Mathf.Max(Mathf.Max(-0.55f - p.x, p.x - 0.02f), Mathf.Abs(p.y) - Mathf.Lerp(0.18f, 0.62f, Mathf.InverseLerp(-0.45f, 0.02f, p.x)));
        return Mathf.Min(box, cone);
    }

    static float Arc(Vector2 p, float r)
    {
        var q = p - new Vector2(0.02f, 0);
        return Mathf.Max(Mathf.Abs(q.magnitude - r) - 0.065f, Mathf.Abs(q.y) - q.x * 1.1f);
    }

    static float Line(Vector2 p, Vector2 a, Vector2 b)
    {
        var d = b - a;
        float t = Mathf.Clamp01(Vector2.Dot(p - a, d) / d.sqrMagnitude);
        return (p - a - d * t).magnitude - 0.075f;
    }
}
