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

    Transform ring, picture, bubble, caption;
    Material ringMat, coreMat, shellMat, picMat, pillMat;
    MeshFilter pillMesh;
    MeshRenderer picRenderer;
    TextMeshPro text;
    Color color;
    float seed, time, stateTime, speed, hover;
    bool wrong;
    Vector3 basePos;

    public static FallingItem Create(Transform parent, Shader soft, Shader bubbleShader, Shader pictureShader, TMP_FontAsset font)
    {
        if (ball == null)
        {
            ball = new MeshMaker().Ball(Vector3.zero, Vector3.one * Radius, Color.white, 40).Build("Pufak");
            torus = new MeshMaker().Torus(Radius * 1.03f, 0.075f, Color.white, 64, 12).Build("Halqa");
            pearl = new MeshMaker().Ball(Vector3.zero, Vector3.one * 0.15f, Color.white, 16).Build("Marvarid");
            quad = MeshMaker.PictureQuad();
            pill = new MeshMaker().Plate(2.36f, 0.50f, 0.18f, 0.25f, Color.white).Build("Yozuv");
            pillTall = new MeshMaker().Plate(2.44f, 0.80f, 0.18f, 0.26f, Color.white).Build("Yozuv 2 qator");
        }
        var item = new GameObject("Buyum").AddComponent<FallingItem>();
        item.transform.SetParent(parent, false);
        item.Setup(soft, bubbleShader, pictureShader, font);
        item.gameObject.SetActive(false);
        return item;
    }

    void Setup(Shader soft, Shader bubbleShader, Shader pictureShader, TMP_FontAsset font)
    {
        ringMat = new Material(soft); ringMat.SetFloat("_Gloss", 0.9f); ringMat.SetFloat("_Rim", 0.5f); ringMat.SetFloat("_Haze", 0);
        pillMat = new Material(soft); pillMat.SetFloat("_Gloss", 0.3f); pillMat.SetFloat("_Glow", 0.25f); pillMat.SetFloat("_Haze", 0);
        coreMat = new Material(bubbleShader) { renderQueue = 3000 }; coreMat.SetFloat(Fill, 1);
        picMat = new Material(pictureShader) { renderQueue = 3001 };
        shellMat = new Material(bubbleShader) { renderQueue = 3002 }; shellMat.SetFloat(Fill, 0);

        bubble = new GameObject("Pufak").transform;
        bubble.SetParent(transform, false);
        Part("Ichi", ball, coreMat, bubble, ShadowCastingMode.Off, 0);
        picture = Part("Rasm", quad, picMat, bubble, ShadowCastingMode.Off, 1);
        picture.localScale = Vector3.one * (Radius * 1.42f);
        picRenderer = picture.GetComponent<MeshRenderer>();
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
        var t = new GameObject("Matn");
        t.transform.SetParent(caption, false);
        t.transform.localPosition = new Vector3(0, 0, -0.13f);
        text = t.AddComponent<TextMeshPro>();
        text.font = font;
        text.fontStyle = FontStyles.Bold;
        text.alignment = TextAlignmentOptions.Center;
        text.enableAutoSizing = true;
        text.fontSizeMin = 1.2f;
        text.fontSizeMax = 3.4f;
        text.color = World.Hex("16264A");
        text.sortingOrder = 3;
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
        picRenderer.enabled = tex != null;
        coreMat.SetColor(Tint, tint);
        shellMat.SetColor(Tint, Color.Lerp(tint, Color.white, 0.25f));
        ringMat.SetColor(BaseColor, tint);
        ringMat.SetFloat(Glow, 0.15f);
        pillMat.SetColor(BaseColor, Color.white);
        SetFade(1);

        bool tall = word.uz.Length > 14;
        pillMesh.sharedMesh = tall ? pillTall : pill;
        text.rectTransform.sizeDelta = tall ? new Vector2(2.2f, 0.72f) : new Vector2(2.08f, 0.42f);
        text.textWrappingMode = tall ? TextWrappingModes.Normal : TextWrappingModes.NoWrap;
        text.text = word.uz;

        transform.position = at;
        transform.localScale = Vector3.one;
        bubble.localScale = caption.localScale = Vector3.one;
        gameObject.SetActive(true);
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
                ring.localScale = Vector3.one * Mathf.Max(0.001f, small);
                caption.localScale = Vector3.one * Mathf.Max(0.001f, small);
                if (k >= 1) { ring.localScale = Vector3.one; Hide(); return; }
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
