using TMPro;
using UnityEngine;
using UnityEngine.Rendering;

/// <summary>Tushayotgan bitta buyum: pufak ichida rasm, atrofida tovlanib aylanadigan halqa, tagida o'zbekcha yozuv.</summary>
public class FallingItem : MonoBehaviour
{
    public const float Radius = 1.12f;
    static readonly int Tint = Shader.PropertyToID("_Tint"), Fade = Shader.PropertyToID("_Fade"), Fill = Shader.PropertyToID("_Fill"), BaseColor = Shader.PropertyToID("_BaseColor"), Glow = Shader.PropertyToID("_Glow"), MainTex = Shader.PropertyToID("_MainTex");
    static Mesh ball, torus, pearl, quad, pill, pillTall;

    public enum Mode { Hidden, Falling, Frozen, Popped, Shown, Leaving }

    public GameWord Word { get; private set; }
    public Mode State { get; private set; }

    Transform ring, picture, bubble, caption, model;
    Material ringMat, coreMat, shellMat, picMat, pillMat, modelMat;
    MeshFilter modelMesh;
    TextMeshPro big;
    Transform trail;
    Material trailMat;
    MeshFilter pillMesh;
    MeshRenderer picRenderer;
    TextMeshPro text;
    Color color;
    float seed, time, stateTime, speed, hover;
    bool wrong;
    Vector3 basePos;

    public static FallingItem Create(Transform parent, Shader soft, Shader bubbleShader, Shader pictureShader, Shader glowShader, TMP_FontAsset font)
    {
        if (ball == null)
        {
            ball = new MeshMaker().Ball(Vector3.zero, Vector3.one * Radius, Color.white, 40).Build("Pufak");
            torus = new MeshMaker().Torus(Radius * 1.03f, 0.075f, Color.white, 64, 12).Build("Halqa");
            pearl = new MeshMaker().Ball(Vector3.zero, Vector3.one * 0.15f, Color.white, 16).Build("Marvarid");
            quad = MeshMaker.PictureQuad();
            pill = new MeshMaker().Plate(2.22f, 0.52f, 0.18f, 0.25f, Color.white).Build("Yozuv");
            pillTall = new MeshMaker().Plate(2.44f, 0.80f, 0.18f, 0.26f, Color.white).Build("Yozuv 2 qator");
        }
        var item = new GameObject("Buyum").AddComponent<FallingItem>();
        item.transform.SetParent(parent, false);
        item.Setup(soft, bubbleShader, pictureShader, glowShader, font);
        item.gameObject.SetActive(false);
        return item;
    }

    void Setup(Shader soft, Shader bubbleShader, Shader pictureShader, Shader glowShader, TMP_FontAsset font)
    {
        ringMat = new Material(soft); ringMat.SetFloat("_Gloss", 0.9f); ringMat.SetFloat("_Rim", 0.5f); ringMat.SetFloat("_Haze", 0);
        pillMat = new Material(soft); pillMat.SetFloat("_Gloss", 0.3f); pillMat.SetFloat("_Glow", 0.25f); pillMat.SetFloat("_Haze", 0);
        coreMat = new Material(bubbleShader) { renderQueue = 3000 }; coreMat.SetFloat(Fill, 1); coreMat.SetFloat("_Cull", 1); // orqa yarmi: model oldida turadi
        modelMat = new Material(soft); modelMat.SetFloat("_Receive", 0.25f); modelMat.SetFloat("_Gloss", 0.55f); modelMat.SetFloat("_Rim", 0.38f); modelMat.SetFloat("_Haze", 0); modelMat.SetFloat(Glow, 0.06f);
        picMat = new Material(pictureShader) { renderQueue = 3001 };
        shellMat = new Material(bubbleShader) { renderQueue = 3002 }; shellMat.SetFloat(Fill, 0);

        bubble = new GameObject("Pufak").transform;
        bubble.SetParent(transform, false);
        Part("Ichi", ball, coreMat, bubble, ShadowCastingMode.Off, 0);
        picture = Part("Rasm", quad, picMat, bubble, ShadowCastingMode.Off, 1);
        picture.localScale = Vector3.one * (Radius * 1.42f);
        picRenderer = picture.GetComponent<MeshRenderer>();
        model = Part("Model", quad, modelMat, bubble, ShadowCastingMode.Off, 0);
        modelMesh = model.GetComponent<MeshFilter>();
        Part("Sirti", ball, shellMat, bubble, ShadowCastingMode.Off, 2);
        var shadow = Part("Soya", ball, ringMat, bubble, ShadowCastingMode.ShadowsOnly, 0);
        shadow.localScale = Vector3.one * 0.92f;

        ring = Part("Halqa", torus, ringMat, bubble, ShadowCastingMode.On, 0);
        for (int i = 0; i < 3; i++)
        {
            float a = i * Mathf.PI * 2 / 3;
            Part("Marvarid", pearl, ringMat, ring, ShadowCastingMode.On, 0).localPosition = new Vector3(Mathf.Cos(a), Mathf.Sin(a), 0) * Radius * 1.03f;
        }

        caption = new GameObject("Yozuv").transform;
        caption.SetParent(transform, false);
        caption.localPosition = new Vector3(0, -Radius - 0.36f, -0.35f);
        pillMesh = Part("Taxtacha", pill, pillMat, caption, ShadowCastingMode.On, 0).GetComponent<MeshFilter>();
        text = Label(caption, new Vector3(0, 0, -0.13f), font, 0.9f, 3.4f);
        big = Label(bubble, new Vector3(0, 0, -0.2f), font, 0.8f, 5f);
        big.rectTransform.sizeDelta = new Vector2(Radius * 1.62f, Radius * 1.1f);
        big.textWrappingMode = TextWrappingModes.Normal;

        // Ortidan cho'zilgan yorug' iz: chetlari yumshoq
        var m = new MeshMaker();
        const int n = 10;
        for (int i = 0; i < n; i++)
            for (int side = -1; side <= 1; side += 2)
            {
                Vector3 P(int k, float x) => new Vector3(x * side * Radius * Mathf.Lerp(0.92f, 0.25f, (float)k / n), 3.4f * k / n, 0);
                Color C(int k, float x) => new Color(1, 1, 1, (1 - x) * 0.34f * Mathf.Pow(1 - (float)k / n, 1.6f));
                m.Sheet(P(i, 0), P(i, 1), P(i + 1, 1), P(i + 1, 0), C(i, 0), C(i, 1), C(i + 1, 1), C(i + 1, 0));
            }
        trailMat = new Material(glowShader) { renderQueue = 2990 };
        trail = Part("Iz", m.Build("Iz"), trailMat, transform, ShadowCastingMode.Off, 0);
        trail.localPosition = new Vector3(0, 0.1f, 0.8f);
    }

    static TextMeshPro Label(Transform parent, Vector3 at, TMP_FontAsset font, float min, float max)
    {
        var go = new GameObject("Matn");
        go.transform.SetParent(parent, false);
        go.transform.localPosition = at;
        var t = go.AddComponent<TextMeshPro>();
        t.font = font;
        t.fontStyle = FontStyles.Bold;
        t.alignment = TextAlignmentOptions.Center;
        t.enableAutoSizing = true;
        t.fontSizeMin = min;
        t.fontSizeMax = max;
        t.overflowMode = TextOverflowModes.Ellipsis;
        t.color = World.Hex("16264A");
        t.sortingOrder = 3;
        return t;
    }

    static Transform Part(string name, Mesh mesh, Material mat, Transform parent, ShadowCastingMode shadows, int order)
    {
        var go = new GameObject(name);
        go.transform.SetParent(parent, false);
        go.AddComponent<MeshFilter>().sharedMesh = mesh;
        var r = go.AddComponent<MeshRenderer>();
        r.sharedMaterial = mat;
        r.shadowCastingMode = shadows;
        r.receiveShadows = false;
        r.sortingOrder = order;
        return go.transform;
    }

    public void Drop(GameWord word, Texture2D tex, Color tint, Vector3 at, float fallSpeed)
    {
        Word = word;
        color = tint;
        basePos = at;
        speed = fallSpeed;
        seed = at.x * 3.7f + at.y;
        time = stateTime = 0;
        hover = 0;
        wrong = false;
        State = Mode.Falling;

        picMat.SetTexture(MainTex, tex);
        // Avval 3D model, bo'lmasa saytdagi rasm, u ham bo'lmasa pufak ichida katta o'zbekcha yozuv
        var mesh = Models.Get(word.image);
        model.gameObject.SetActive(mesh != null);
        if (mesh != null) modelMesh.sharedMesh = mesh;
        picRenderer.enabled = mesh == null && tex != null;
        bool onlyText = mesh == null && tex == null;
        big.gameObject.SetActive(onlyText);
        big.text = word.uz;
        caption.gameObject.SetActive(!onlyText);
        coreMat.SetColor(Tint, tint);
        shellMat.SetColor(Tint, Color.Lerp(tint, Color.white, 0.25f));
        ringMat.SetColor(BaseColor, tint);
        ringMat.SetFloat(Glow, 0.15f);
        pillMat.SetColor(BaseColor, Color.white);
        SetFade(1);

        bool tall = word.uz.Length > 13;
        pillMesh.sharedMesh = tall ? pillTall : pill;
        text.rectTransform.sizeDelta = tall ? new Vector2(2.2f, 0.72f) : new Vector2(1.92f, 0.44f);
        text.textWrappingMode = tall ? TextWrappingModes.Normal : TextWrappingModes.NoWrap;
        text.text = word.uz;

        transform.position = at;
        transform.localScale = Vector3.one;
        bubble.localScale = caption.localScale = Vector3.one;
        gameObject.SetActive(true);
        var c = Color.Lerp(tint, Color.white, 0.35f);
        trailMat.SetColor("_Tint", c);
    }

    void SetFade(float f)
    {
        coreMat.SetFloat(Fade, f);
        shellMat.SetFloat(Fade, f);
        picMat.SetFloat(Fade, f);
    }

    void Go(Mode m) { State = m; stateTime = 0; }

    public void Freeze() { if (State == Mode.Falling) Go(Mode.Frozen); }
    public void Leave() { if (State != Mode.Hidden && State != Mode.Popped) Go(Mode.Leaving); }
    public void Pop() { Go(Mode.Popped); }

    /// <summary>Noto'g'ri bosilganini ko'rsatadi: qizaradi va titraydi.</summary>
    public void MarkWrong()
    {
        wrong = true;
        ringMat.SetColor(BaseColor, World.Hex("EF4444"));
        coreMat.SetColor(Tint, World.Hex("F87171"));
        pillMat.SetColor(BaseColor, World.Hex("FFD5D5"));
        Go(Mode.Frozen);
    }

    /// <summary>Xatodan keyin to'g'ri javobni ajratib ko'rsatadi.</summary>
    public void Reveal(Vector3 to)
    {
        ringMat.SetColor(BaseColor, World.Hex("22C55E"));
        ringMat.SetFloat(Glow, 0.5f);
        coreMat.SetColor(Tint, World.Hex("86EFAC"));
        pillMat.SetColor(BaseColor, World.Hex("D3F9DF"));
        basePos = to;
        Go(Mode.Shown);
    }

    public void Hide() { State = Mode.Hidden; gameObject.SetActive(false); }

    public Vector3 Center => transform.position;
    public Color TintColor => color;

    /// <summary>Bosilgan nuqta buyumga qanchalik yaqin: 1 dan kichik bo'lsa tegdi.</summary>
    public float HitDistance(Vector3 p)
    {
        var d = p - transform.position;
        float circle = new Vector2(d.x, d.y).magnitude / (Radius * 1.12f);
        float label = Mathf.Max(Mathf.Abs(d.x) / 1.25f, Mathf.Abs(d.y - caption.localPosition.y) / 0.45f);
        return Mathf.Min(circle, label);
    }

    public void SetHover(bool on) => hover = Mathf.MoveTowards(hover, on ? 1 : 0, Time.deltaTime * 8);

    void Update()
    {
        float dt = Time.deltaTime;
        time += dt;
        stateTime += dt;

        // Halqa kamera tomonga qarab tovlanadi: rasm ustini hech qachon to'smaydi
        ring.localRotation = Quaternion.Euler(Mathf.Sin(time * 1.3f + seed) * 24, Mathf.Cos(time * 1.05f + seed) * 28, 0) * Quaternion.Euler(0, 0, time * 55 + seed * 40);
        picture.localRotation = Quaternion.Euler(0, Mathf.Sin(time * 1.1f + seed) * 14, Mathf.Sin(time * 1.6f + seed) * 7);
        model.localRotation = Quaternion.Euler(Mathf.Sin(time * 0.9f + seed) * 9, Mathf.Sin(time * 0.75f + seed) * 32, Mathf.Sin(time * 1.3f + seed) * 5);
        caption.localRotation = Quaternion.Euler(0, Mathf.Sin(time * 0.9f + seed) * 5, 0);

        float scale = 1 + hover * 0.06f;
        switch (State)
        {
            case Mode.Falling:
                basePos += Vector3.down * (speed * dt);
                transform.position = basePos + new Vector3(Mathf.Sin(time * 1.2f + seed) * 0.07f, 0, 0);
                break;
            case Mode.Frozen:
                if (wrong) transform.position = basePos + Vector3.right * (Mathf.Sin(stateTime * 48) * 0.16f * Mathf.Exp(-stateTime * 5));
                break;
            case Mode.Shown:
                transform.position = Vector3.Lerp(transform.position, basePos, 1 - Mathf.Exp(-dt * 7));
                scale = 1.16f + Mathf.Sin(stateTime * 7) * 0.04f;
                break;
            case Mode.Popped:
            {
                float k = Mathf.Clamp01(stateTime / 0.22f);
                scale = 1 + Mathf.Sin(k * Mathf.PI * 0.5f) * 0.35f;
                SetFade(1 - k);
                float small = Mathf.Clamp01(1 - k * k);
                ring.localScale = model.localScale = Vector3.one * Mathf.Max(0.001f, small);
                caption.localScale = Vector3.one * Mathf.Max(0.001f, small);
                if (k >= 1) { ring.localScale = model.localScale = Vector3.one; Hide(); return; }
                break;
            }
            case Mode.Leaving:
            {
                float k = Mathf.Clamp01(stateTime / 0.35f);
                scale = Mathf.Max(0.001f, 1 - k * k);
                if (k >= 1) { Hide(); return; }
                break;
            }
        }
        transform.localScale = Vector3.one * scale;
    }
}
