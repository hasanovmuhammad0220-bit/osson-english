using System.Collections.Generic;
using UnityEngine;

/// <summary>Orqa manzara: osmondagi orollar, daraxtlar, uycha va bulutlar. Kamera ekran shakliga moslashadi.</summary>
public class World : MonoBehaviour
{
    static readonly Color Grass = Hex("5EC43F"), GrassLight = Hex("93DE4F"), GrassDark = Hex("3C9A3A"), Earth = Hex("B8723F"), EarthLight = Hex("D69A5E"), Stone = Hex("8E6B7A"), StoneLight = Hex("B08CA0"), StoneDark = Hex("65507A");
    static readonly Color Leaf = Hex("3FB65A"), LeafLight = Hex("7ED957"), Blossom = Hex("FF9EBB"), Trunk = Hex("9A6238"), Cream = Hex("FFF3DC"), Roof = Hex("F2545B"), Gold = Hex("FFC83D"), Blue = Hex("3B82F6");

    Material soft, glow, fall, pond;
    Transform rays;
    Camera cam;
    readonly List<(Transform t, Vector3 home, float speed, float phase)> floating = new List<(Transform, Vector3, float, float)>();
    readonly List<(Transform t, float speed)> clouds = new List<(Transform, float)>();
    float shake;
    Vector3 camHome;

    /// <summary>Buyumlar tushadigan tekislikdagi (z = 0) ko'rinadigan maydon.</summary>
    public Rect View { get; private set; }
    public bool Portrait { get; private set; }

    public static Color Hex(string h) => ColorUtility.TryParseHtmlString("#" + h, out var c) ? c : Color.magenta;

    public void Create(Shader softShader, Shader glowShader, Shader waterShader, Shader cloudShader, Shader particleShader, Camera camera)
    {
        cam = camera;
        soft = new Material(softShader);
        soft.SetFloat("_Gloss", 0.12f);
        soft.SetFloat("_Rim", 0.24f);
        glow = new Material(glowShader);
        fall = new Material(waterShader);
        fall.SetFloat("_Fall", 1);
        pond = new Material(waterShader);

        MainIsland();
        Island(new Vector3(-7.2f, 6.2f, 17), 2.5f, 11, 0);
        Island(new Vector3(6.6f, 9.6f, 24), 2.9f, 23, 1);
        Island(new Vector3(-16.5f, 7.8f, 27), 3.6f, 37, 1);
        Island(new Vector3(16.0f, 4.4f, 20), 3.2f, 51, 0);
        Island(new Vector3(-1.5f, 15.0f, 38), 2.8f, 67, 2);
        Clouds(cloudShader);
        Rainbow();
        Rays();
        Balloon(new Vector3(9.5f, 8.8f, 30), 1.5f, Hex("FF5A5F"), Hex("FFF1D6"));
        Balloon(new Vector3(-4.4f, 11.5f, 44), 1.7f, Hex("7C5CFF"), Hex("FFD84D"));
        Fireflies(particleShader);
        Fit();
    }

    // ---- Bulutlar: ko'p yumshoq momiq bo'lagidan yig'iladi, hajmli ko'rinadi ----

    void Clouds(Shader shader)
    {
        var mat = new Material(shader) { mainTexture = Puff(128) };
        var rnd = new System.Random(5);
        float R(float a, float b) => a + (float)rnd.NextDouble() * (b - a);
        var spots = new List<(Vector3 at, float size, int parts)>();
        for (int i = 0; i < 11; i++) spots.Add((new Vector3(-30 + i * 6 + R(-2, 2), R(1, 20), R(20, 50)), R(0.9f, 1.7f), 15));
        for (int i = 0; i < 9; i++) spots.Add((new Vector3(-36 + i * 9 + R(-2, 2), R(-6.5f, -3.5f), R(24, 46)), R(2.4f, 3.4f), 18)); // orol ortidagi bulut dengizi
        foreach (var (at, size, parts) in spots)
        {
            var v = new List<Vector3>(); var uv = new List<Vector2>(); var c = new List<Color>(); var t = new List<int>();
            for (int p = 0; p < parts; p++)
            {
                float u = (p + 0.5f) / parts * 2 - 1, mid = Mathf.Sqrt(Mathf.Max(0, 1 - u * u));
                float r = 0.7f + 0.9f * mid * R(0.75f, 1.15f), y = R(0, 1) * mid * 1.15f;
                var o = new Vector3(u * 3.0f + R(-0.25f, 0.25f), y, R(-0.5f, 0.5f));
                float turn = R(-0.5f, 0.5f), light = Mathf.Lerp(0.50f, 1f, y / 1.15f);
                int n = v.Count;
                for (int k = 0; k < 4; k++)
                {
                    float a = turn + Mathf.PI * (0.25f + k * 0.5f);
                    v.Add(o + new Vector3(Mathf.Cos(a), Mathf.Sin(a) * 0.86f, 0) * r * 1.42f);
                    uv.Add(new Vector2(k == 0 || k == 3 ? 1 : 0, k < 2 ? 1 : 0));
                    c.Add(new Color(light, light, light, 0.95f));
                }
                t.AddRange(new[] { n, n + 1, n + 2, n, n + 2, n + 3 });
            }
            var m = new Mesh { name = "Bulut" };
            m.SetVertices(v); m.SetUVs(0, uv); m.SetColors(c); m.SetTriangles(t, 0); m.RecalculateBounds();
            var tr = Spawn("Bulut", m, mat, transform, false);
            tr.localPosition = at;
            tr.localScale = Vector3.one * size;
            clouds.Add((tr, R(0.10f, 0.32f)));
        }
    }

    static Texture2D Puff(int size)
    {
        var tex = new Texture2D(size, size, TextureFormat.RGBA32, true) { wrapMode = TextureWrapMode.Clamp, name = "Momiq" };
        var px = new Color32[size * size];
        for (int y = 0; y < size; y++)
            for (int x = 0; x < size; x++)
            {
                float u = (x + 0.5f) / size * 2 - 1, w = (y + 0.5f) / size * 2 - 1;
                float n = Mathf.PerlinNoise(u * 2.2f + 7, w * 2.2f + 3) * 0.6f + Mathf.PerlinNoise(u * 5 + 1, w * 5 + 9) * 0.3f + Mathf.PerlinNoise(u * 11 + 4, w * 11 + 2) * 0.1f;
                float d = Mathf.Sqrt(u * u + w * w) + (n - 0.5f) * 0.55f;
                float a = Mathf.SmoothStep(1, 0, Mathf.InverseLerp(0.38f, 0.86f, d)) * Mathf.SmoothStep(1, 0, Mathf.InverseLerp(0.85f, 1f, Mathf.Sqrt(u * u + w * w)));
                float light = Mathf.Clamp01(0.55f + w * 0.42f - u * 0.16f + (n - 0.5f) * 0.6f);
                px[y * size + x] = new Color(light, light, light, a);
            }
        tex.SetPixels32(px);
        tex.Apply(true, true);
        return tex;
    }

    // ---- Kamalak, quyosh nurlari, havo sharlari, uchqunlar ----

    void Rainbow()
    {
        var bands = new[] { Hex("FF4D5E"), Hex("FF9A3D"), Hex("FFE14D"), Hex("5BE36B"), Hex("45B6FF"), Hex("8A6BFF") };
        var m = new MeshMaker();
        const int seg = 60;
        Vector3 P(float r, int i) => new Vector3(Mathf.Cos(Mathf.PI * i / seg) * r, Mathf.Sin(Mathf.PI * i / seg) * r, 0);
        for (int b = 0; b <= bands.Length; b++)
        {
            Color inner = b < bands.Length ? bands[b] : bands[bands.Length - 1], outer = b > 0 ? bands[b - 1] : bands[0];
            float r1 = 21 - b * 0.55f, r0 = r1 - 0.55f;
            for (int i = 0; i < seg; i++)
            {
                float Fade(int k) => 0.24f * Mathf.SmoothStep(0, 1, Mathf.Sin(Mathf.PI * k / seg) * 1.4f);
                Color A(Color c, float a) { c.a = a; return c; }
                float o = b == 0 ? 0 : 1, n = b == bands.Length ? 0 : 1;
                m.Sheet(P(r1, i), P(r1, i + 1), P(r0, i + 1), P(r0, i), A(outer, o * Fade(i)), A(outer, o * Fade(i + 1)), A(inner, n * Fade(i + 1)), A(inner, n * Fade(i)));
            }
        }
        var t = Spawn("Kamalak", m.Build("Kamalak"), new Material(glow) { renderQueue = 2910 }, transform, false);
        t.localPosition = new Vector3(5, -5, 52);
    }

    void Rays()
    {
        var m = new MeshMaker();
        var rnd = new System.Random(3);
        for (int i = 0; i < 7; i++)
        {
            float a = -0.30f - i * 0.135f, w = 0.022f + (float)rnd.NextDouble() * 0.035f, far = 25 + (float)rnd.NextDouble() * 8;
            Color near = new Color(1, 0.88f, 0.62f, 0.15f), end = near;
            end.a = 0;
            var side = near; side.a = 0;
            Vector3 D(float x) => new Vector3(Mathf.Cos(x), Mathf.Sin(x), 0);
            m.Sheet(D(a - w) * 3, D(a) * 3, D(a) * far, D(a - w) * far, side, near, end, end);
            m.Sheet(D(a) * 3, D(a + w) * 3, D(a + w) * far, D(a) * far, near, side, end, end);
        }
        var mat = new Material(glow) { renderQueue = 2980 };
        mat.SetFloat("_Pulse", 0.55f);
        rays = Spawn("Quyosh nurlari", m.Build("Nurlar"), mat, transform, false);
    }

    void Balloon(Vector3 at, float r, Color a, Color b)
    {
        var m = new MeshMaker();
        const int gores = 8;
        for (int g = 0; g < gores; g++) // rangli bo'laklar
        {
            var c = g % 2 == 0 ? a : b;
            for (int k = 0; k < 4; k++)
                for (int i = 0; i < 14; i++)
                {
                    Vector3 P(int row, int col, out Vector3 n)
                    {
                        float v = Mathf.PI * 0.93f * row / 14, u = Mathf.PI * 2 * (g + col / 4f) / gores;
                        float pr = Mathf.Sin(v) * (1 + 0.05f * Mathf.Sin(Mathf.PI * col / 4f)), py = Mathf.Cos(v) * (v > 1.57f ? 1.28f : 1);
                        n = new Vector3(Mathf.Cos(u) * pr, py * 0.8f, Mathf.Sin(u) * pr).normalized;
                        return new Vector3(Mathf.Cos(u) * pr, py, Mathf.Sin(u) * pr) * r;
                    }
                    var p0 = P(i, k, out var n0); var p1 = P(i, k + 1, out var n1); var p2 = P(i + 1, k + 1, out var n2); var p3 = P(i + 1, k, out var n3);
                    m.Sheet(p0, p1, p2, p3, c, c, c, c, n0, n1, n2, n3);
                }
        }
        var basket = new Vector3(0, -r * 1.75f, 0);
        m.Soft(basket, new Vector3(0.52f, 0.42f, 0.52f) * r, 0.08f * r, Trunk);
        m.Soft(basket + Vector3.up * 0.2f * r, new Vector3(0.60f, 0.09f, 0.60f) * r, 0.04f * r, Gold);
        for (int x = -1; x <= 1; x += 2)
            for (int z = -1; z <= 1; z += 2)
                m.Tube(new[] { basket + new Vector3(x * 0.22f, 0.2f, z * 0.22f) * r, new Vector3(x * 0.24f, -1.1f, z * 0.24f) * r }, 0.02f * r, 0.02f * r, Trunk, 5, 1);
        var t = Spawn("Havo shari", m.Build("Havo shari"), soft, transform, false);
        t.localPosition = at;
        floating.Add((t, at, 0.42f, at.x));
    }

    void Fireflies(Shader shader)
    {
        var go = new GameObject("Uchuvchi uchqunlar");
        go.transform.SetParent(transform, false);
        go.transform.localPosition = new Vector3(0, 3.5f, 1);
        var ps = go.AddComponent<ParticleSystem>();
        ps.Stop(true, ParticleSystemStopBehavior.StopEmittingAndClear);
        var main = ps.main;
        main.startLifetime = new ParticleSystem.MinMaxCurve(3, 6);
        main.startSpeed = new ParticleSystem.MinMaxCurve(0.05f, 0.25f);
        main.startSize = new ParticleSystem.MinMaxCurve(0.04f, 0.11f);
        main.startColor = new ParticleSystem.MinMaxGradient(new Color(1, 0.95f, 0.65f, 0.9f), new Color(1, 1, 1, 0.8f));
        main.maxParticles = 60;
        main.prewarm = true;
        var em = ps.emission; em.rateOverTime = 10;
        var sh = ps.shape; sh.shapeType = ParticleSystemShapeType.Box; sh.scale = new Vector3(16, 9, 5);
        var vel = ps.velocityOverLifetime; vel.enabled = true; vel.y = new ParticleSystem.MinMaxCurve(0.1f, 0.35f); vel.x = new ParticleSystem.MinMaxCurve(-0.15f, 0.15f); vel.z = new ParticleSystem.MinMaxCurve(0, 0);
        var size = ps.sizeOverLifetime; size.enabled = true;
        size.size = new ParticleSystem.MinMaxCurve(1, new AnimationCurve(new Keyframe(0, 0), new Keyframe(0.3f, 1), new Keyframe(0.6f, 0.5f), new Keyframe(0.8f, 1), new Keyframe(1, 0)));
        var r = go.GetComponent<ParticleSystemRenderer>();
        r.sharedMaterial = new Material(shader);
        ps.Play();
    }

    Transform Spawn(string name, Mesh mesh, Material mat, Transform parent, bool shadows)
    {
        var go = new GameObject(name);
        go.transform.SetParent(parent, false);
        go.AddComponent<MeshFilter>().sharedMesh = mesh;
        var r = go.AddComponent<MeshRenderer>();
        r.sharedMaterial = mat;
        r.shadowCastingMode = shadows ? UnityEngine.Rendering.ShadowCastingMode.On : UnityEngine.Rendering.ShadowCastingMode.Off;
        r.receiveShadows = shadows;
        return go.transform;
    }

    /// <summary>Orol yuzasining balandligi: o'rtasi sal do'ng.</summary>
    static float Height(float r, float size) => 0.16f * Mathf.Cos(Mathf.Clamp01(r / size) * Mathf.PI * 0.5f);

    static void Ground(MeshMaker m, float r, float depth, float seed)
    {
        // Tepasi o't, cheti yumaloq, pasti toraygan qatlamli qoya
        var p = new List<Vector2>(); var c = new List<Color>();
        for (int i = 0; i <= 9; i++) { float k = i / 9f * 0.95f; p.Add(new Vector2(r * k, Height(r * k, r))); c.Add(Color.Lerp(GrassLight, Grass, Mathf.PerlinNoise(k * 5, seed))); }
        p.Add(new Vector2(r * 1.00f, -0.10f)); c.Add(Grass);
        p.Add(new Vector2(r * 1.02f, -0.28f)); c.Add(GrassDark);
        p.Add(new Vector2(r * 0.96f, -0.48f)); c.Add(GrassDark);
        m.Lathe(Vector3.zero, p.ToArray(), c.ToArray(), 72, 0.09f, seed);
        p.Clear(); c.Clear();
        var layers = new[] { Earth, EarthLight, Earth, Stone, StoneLight, Stone, StoneDark };
        for (int i = 0; i <= 14; i++)
        {
            float k = i / 14f, ledge = i % 2 == 0 ? 1 : 0.93f;
            p.Add(new Vector2(r * 0.94f * Mathf.Pow(1 - k, 0.72f) * ledge, -0.40f - (depth - 0.4f) * k));
            c.Add(layers[Mathf.Min(i / 2, layers.Length - 1)]);
        }
        m.Lathe(Vector3.zero, p.ToArray(), c.ToArray(), 56, 0.20f, seed);
        // Chetdan osilgan o't tutamlari
        var rnd = new System.Random((int)seed);
        for (int i = 0; i < 26; i++)
        {
            float a = i / 26f * Mathf.PI * 2, s = 0.10f + (float)rnd.NextDouble() * 0.12f;
            m.Ball(new Vector3(Mathf.Cos(a) * r * 0.97f, -0.34f - s, Mathf.Sin(a) * r * 0.97f), new Vector3(s * 1.5f, s * 1.9f, s * 1.5f), i % 2 == 0 ? Grass : GrassDark, 10);
        }
    }

    static void Tuft(MeshMaker m, Vector3 at, float s, System.Random rnd)
    {
        for (int i = 0; i < 6; i++)
        {
            float a = (float)rnd.NextDouble() * Mathf.PI * 2, lean = 0.05f + (float)rnd.NextDouble() * 0.10f, h = (0.16f + (float)rnd.NextDouble() * 0.16f) * s;
            var d = new Vector3(Mathf.Cos(a), 0, Mathf.Sin(a)) * s;
            var tip = Color.Lerp(GrassLight, Hex("D6F56A"), (float)rnd.NextDouble()); tip.a = 0; // uchi shamolda tebranadi
            Vector3 b = at + d * 0.04f, t = b + d * lean + Vector3.up * h, w = Vector3.right * 0.028f * s, up = new Vector3(0, 0.8f, -0.6f);
            m.Sheet(b - w, t, t, b + w, GrassDark, tip, tip, GrassDark, up);
        }
    }

    /// <summary>Orol chetidan oqib tushadigan sharshara.</summary>
    void Waterfall(Transform island, Vector3 lip, float width, float length)
    {
        var m = new MeshMaker();
        const int n = 16;
        Vector3 P(float side, int i)
        {
            float k = (float)i / n;
            return lip + new Vector3(side * width * (0.5f + k * 0.16f), 0.06f - length * k * k * (1.35f - 0.35f * k), -0.75f * Mathf.Sqrt(k));
        }
        for (int i = 0; i < n; i++)
            for (int s = 0; s < 4; s++)
            {
                float a = s / 4f, b = (s + 1) / 4f, y0 = (float)i / n, y1 = (float)(i + 1) / n;
                m.Sheet(P(a * 2 - 1, i), P(b * 2 - 1, i), P(b * 2 - 1, i + 1), P(a * 2 - 1, i + 1), Uv(a, y0), Uv(b, y0), Uv(b, y1), Uv(a, y1));
            }
        Spawn("Sharshara", m.Build("Sharshara"), fall, island, false);
    }

    static Color Uv(float u, float v) => new Color(u, v, 0, 1).gamma; // shader rangni koordinata deb o'qiydi

    void Pond(Transform parent, Vector3 at, float rx, float rz)
    {
        var m = new MeshMaker();
        const int seg = 48, rings = 5;
        Vector3 P(int r, int s)
        {
            float a = s * Mathf.PI * 2 / seg, k = (float)r / rings * (1 + 0.10f * Mathf.Sin(a * 2 + 1) + 0.06f * Mathf.Sin(a * 3));
            return at + new Vector3(Mathf.Cos(a) * rx * k, 0, Mathf.Sin(a) * rz * k);
        }
        for (int r = 0; r < rings; r++)
            for (int s = 0; s < seg; s++)
                m.Sheet(P(r, s), P(r, s + 1), P(r + 1, s + 1), P(r + 1, s), Uv((float)r / rings, (float)s / seg), Uv((float)r / rings, (s + 1f) / seg), Uv((r + 1f) / rings, (s + 1f) / seg), Uv((r + 1f) / rings, (float)s / seg), Vector3.up);
        Spawn("Hovuz", m.Build("Hovuz"), pond, parent, false);

        var e = new MeshMaker();
        var rnd = new System.Random(4);
        for (int s = 0; s < 30; s++)
        {
            float a = s * Mathf.PI * 2 / 30, k = 1.05f * (1 + 0.10f * Mathf.Sin(a * 2 + 1) + 0.06f * Mathf.Sin(a * 3)), q = 0.10f + (float)rnd.NextDouble() * 0.09f;
            e.Ball(at + new Vector3(Mathf.Cos(a) * rx * k, 0, Mathf.Sin(a) * rz * k), new Vector3(q * 1.3f, q * 0.8f, q), Color.Lerp(Hex("B9B4CB"), Hex("E6E1F0"), (float)rnd.NextDouble()), 10);
        }
        foreach (var (x, z, q) in new[] { (-0.45f, 0.2f, 0.20f), (-0.1f, -0.35f, 0.16f), (0.5f, 0.1f, 0.22f) })
        {
            var c = at + new Vector3(x * rx, 0.025f, z * rz);
            e.Ball(c, new Vector3(q, 0.02f, q), Leaf, 18);
            if (q > 0.18f)
                for (int i = 0; i < 6; i++) { float a = i * Mathf.PI / 3; e.Ball(c + new Vector3(Mathf.Cos(a) * 0.06f, 0.07f, Mathf.Sin(a) * 0.06f), new Vector3(0.05f, 0.06f, 0.05f), Hex("FFB3D1"), 8); }
        }
        Spawn("Hovuz cheti", e.Build("Hovuz cheti"), soft, parent, true);
    }

    static void Tree(MeshMaker m, Vector3 at, float s, Color leaf)
    {
        m.Tube(new[] { at + new Vector3(0, -0.1f, 0) * s, at + new Vector3(0.03f, 0.45f, 0) * s, at + new Vector3(-0.02f, 1.1f, 0) * s }, 0.16f * s, 0.09f * s, Trunk, 12);
        m.Tube(new[] { at + new Vector3(0, 0.62f, 0) * s, at + new Vector3(0.22f, 0.95f, -0.05f) * s }, 0.06f * s, 0.04f * s, Trunk, 8, 2);
        Color low = Color.Lerp(leaf, Hex("1E5F6B"), 0.28f), high = Color.Lerp(leaf, Hex("FFFBC2"), 0.30f);
        low.a = 0.8f; high.a = 0.4f; leaf.a = 0.6f;
        void L(float x, float y, float z, float r, Color c) => m.Ball(at + new Vector3(x, y, z) * s, new Vector3(r, r * 0.92f, r) * s, c, 22);
        L(0, 1.22f, 0.05f, 0.56f, low); L(0.42f, 1.10f, -0.02f, 0.38f, low); L(-0.43f, 1.12f, 0.02f, 0.40f, low);
        L(0.24f, 1.40f, -0.24f, 0.40f, leaf); L(-0.24f, 1.44f, -0.22f, 0.42f, leaf); L(0.02f, 1.18f, -0.36f, 0.34f, leaf);
        L(0.05f, 1.74f, -0.02f, 0.42f, high); L(-0.18f, 1.72f, -0.20f, 0.24f, high); L(0.34f, 1.60f, -0.22f, 0.22f, high);
    }

    static void Bush(MeshMaker m, Vector3 at, float s, Color c)
    {
        m.Ball(at + new Vector3(0, 0.2f, 0) * s, new Vector3(0.42f, 0.34f, 0.4f) * s, c, 14);
        m.Ball(at + new Vector3(0.36f, 0.14f, 0.05f) * s, new Vector3(0.3f, 0.25f, 0.3f) * s, c, 14);
        m.Ball(at + new Vector3(-0.34f, 0.12f, 0) * s, new Vector3(0.28f, 0.22f, 0.28f) * s, c, 14);
    }

    static void Flower(MeshMaker m, Vector3 at, Color c)
    {
        m.Ball(at + Vector3.up * 0.10f, new Vector3(0.018f, 0.12f, 0.018f), GrassDark, 6);
        for (int i = 0; i < 5; i++)
        {
            float a = i * Mathf.PI * 2 / 5;
            m.Ball(at + new Vector3(Mathf.Cos(a) * 0.075f, 0.22f + Mathf.Sin(a) * 0.075f, 0), new Vector3(0.055f, 0.055f, 0.03f), c, 8);
        }
        m.Ball(at + new Vector3(0, 0.22f, -0.02f), new Vector3(0.045f, 0.045f, 0.04f), Gold, 8);
    }

    static void House(MeshMaker m, Vector3 at, float s)
    {
        m.Box(at + new Vector3(0, 0.45f, 0) * s, new Vector3(1.2f, 0.95f, 1.0f) * s, Cream);
        m.Roof(at + new Vector3(0, 0.9f, 0) * s, new Vector3(1.55f, 0.7f, 1.3f) * s, Roof);
        m.Box(at + new Vector3(0, 0.3f, -0.5f) * s, new Vector3(0.28f, 0.56f, 0.06f) * s, Trunk);
        m.Box(at + new Vector3(-0.38f, 0.55f, -0.5f) * s, new Vector3(0.24f, 0.24f, 0.05f) * s, Blue);
        m.Box(at + new Vector3(0.38f, 0.55f, -0.5f) * s, new Vector3(0.24f, 0.24f, 0.05f) * s, Blue);
        m.Box(at + new Vector3(0.4f, 1.45f, 0.1f) * s, new Vector3(0.18f, 0.5f, 0.18f) * s, Stone);
    }

    static void Books(MeshMaker m, Vector3 at)
    {
        var cols = new[] { Blue, Roof, Gold };
        for (int i = 0; i < 3; i++)
        {
            var p = at + Vector3.up * (0.1f + i * 0.2f);
            float yaw = -18 + i * 22;
            m.Box(p, new Vector3(0.95f, 0.18f, 0.68f), cols[i], yaw);
            m.Box(p + Quaternion.Euler(0, yaw, 0) * new Vector3(0.03f, 0, -0.02f), new Vector3(0.93f, 0.12f, 0.68f), Cream, yaw);
        }
    }

    void MainIsland()
    {
        var m = new MeshMaker();
        const float R = 8.2f;
        Vector3 On(float x, float z) => new Vector3(x, Height(new Vector2(x, z).magnitude, R) - 0.01f, z);
        Ground(m, R, 6.5f, 3);
        Tree(m, On(-6.0f, 1.2f), 1.35f, Leaf);
        Tree(m, On(6.0f, 1.6f), 1.5f, Blossom);
        Tree(m, On(-4.3f, 4.2f), 1.25f, LeafLight);
        Tree(m, On(4.0f, 5.0f), 1.2f, Leaf);
        Tree(m, On(-2.0f, 5.6f), 1.1f, Blossom);
        Tree(m, On(1.6f, 6.0f), 1.25f, LeafLight);
        Books(m, On(-2.45f, 2.3f));
        Bush(m, On(2.7f, 3.2f), 1.2f, Leaf);
        Bush(m, On(-4.5f, -0.3f), 1.0f, LeafLight);
        Bush(m, On(4.8f, -0.6f), 1.0f, Leaf);
        Bush(m, On(-0.6f, 4.4f), 0.9f, Leaf);
        // Yog'och panjara
        for (int i = 0; i < 9; i++)
        {
            var p = On(-3.4f + i * 0.72f, 3.9f + 0.35f * Mathf.Sin(i * 0.7f));
            m.Soft(p + Vector3.up * 0.26f, new Vector3(0.13f, 0.62f, 0.09f), 0.04f, Cream, 3);
            if (i > 0)
            {
                var q = On(-3.4f + (i - 1) * 0.72f, 3.9f + 0.35f * Mathf.Sin((i - 1) * 0.7f));
                foreach (var h in new[] { 0.18f, 0.40f }) m.Tube(new[] { q + Vector3.up * h, p + Vector3.up * h }, 0.032f, 0.032f, Cream, 6, 1);
            }
        }
        // Qo'ziqorinlar
        foreach (var (x, z, k) in new[] { (-3.2f, 0.7f, 1f), (-2.9f, 0.45f, 0.65f), (3.9f, 1.0f, 0.9f) })
        {
            var p = On(x, z);
            m.Tube(new[] { p, p + Vector3.up * 0.22f * k }, 0.07f * k, 0.055f * k, Cream, 10, 2);
            m.Ball(p + Vector3.up * 0.25f * k, new Vector3(0.20f, 0.14f, 0.20f) * k, Roof, 18);
            foreach (var d in new[] { new Vector3(0, 0.7f, -0.7f), new Vector3(0.7f, 0.6f, -0.3f), new Vector3(-0.7f, 0.6f, -0.3f) }) m.Patch(p + Vector3.up * 0.25f * k, new Vector3(0.20f, 0.14f, 0.20f) * k, d, 0.22f, 6, Color.white);
        }
        var rnd = new System.Random(9);
        float N() => (float)rnd.NextDouble();
        bool Dry(float x, float z) => new Vector2((x - 1.15f) / 2.0f, (z + 0.35f) / 1.25f).magnitude > 1.05f;
        var petals = new[] { Color.white, Hex("FF7BA5"), Hex("FFD84D"), Hex("B58CFF") };
        for (int i = 0; i < 64; i++)
        {
            float a = N() * Mathf.PI * 2, r = 0.8f + N() * 6.2f, x = Mathf.Cos(a) * r, z = Mathf.Sin(a) * r * 0.85f;
            if (Dry(x, z)) Flower(m, On(x, z), petals[i % petals.Length]);
        }
        for (int i = 0; i < 420; i++)
        {
            float a = N() * Mathf.PI * 2, r = Mathf.Sqrt(N()) * 7.2f, x = Mathf.Cos(a) * r, z = Mathf.Sin(a) * r;
            if (Dry(x, z)) Tuft(m, On(x, z), 0.8f + N() * 0.7f, rnd);
        }
        var island = Spawn("Asosiy orol", m.Build("Asosiy orol"), soft, transform, true);
        Pond(island, new Vector3(1.15f, 0.185f, -0.35f), 1.65f, 0.95f);
    }

    void Island(Vector3 at, float r, float seed, int kind)
    {
        var m = new MeshMaker();
        Ground(m, r, r * 1.25f, seed);
        if (kind == 0) { House(m, new Vector3(0.2f, 0.12f, 0), r * 0.42f); Tree(m, new Vector3(-r * 0.6f, 0.05f, 0.2f), r * 0.42f, Leaf); Bush(m, new Vector3(r * 0.62f, 0.05f, -0.3f), 0.9f, LeafLight); }
        else if (kind == 1) { Tree(m, new Vector3(-r * 0.35f, 0.1f, 0), r * 0.5f, Blossom); Tree(m, new Vector3(r * 0.4f, 0.1f, 0.3f), r * 0.4f, LeafLight); Bush(m, new Vector3(0.1f, 0.12f, -r * 0.5f), 0.9f, Leaf); }
        else { Tree(m, new Vector3(0, 0.1f, 0), r * 0.6f, Leaf); }
        var rnd = new System.Random((int)seed);
        for (int i = 0; i < 40; i++)
        {
            float a = (float)rnd.NextDouble() * Mathf.PI * 2, q = Mathf.Sqrt((float)rnd.NextDouble()) * r * 0.85f;
            Tuft(m, new Vector3(Mathf.Cos(a) * q, Height(q, r) - 0.02f, Mathf.Sin(a) * q), 1.1f, rnd);
        }
        var t = Spawn("Orol", m.Build("Orol"), soft, transform, false);
        if (kind < 2) Waterfall(t, new Vector3(kind == 0 ? -r * 0.12f : r * 0.18f, 0.02f, -r * 0.93f), r * 0.34f, r * 2.3f);
        t.localPosition = at;
        t.localRotation = Quaternion.Euler(0, seed * 7 % 40 - 20, 0);
        floating.Add((t, at, 0.35f + seed % 5 * 0.05f, seed));
    }

    /// <summary>Telefonda (tik) ham, kompyuterda (yotiq) ham buyumlar maydoni to'liq ko'rinsin.</summary>
    public void Fit()
    {
        float aspect = Mathf.Max(0.3f, (float)cam.pixelWidth / Mathf.Max(1, cam.pixelHeight));
        Portrait = aspect < 1.05f;
        const float needWidth = 6.4f, needHeight = 10f;
        float h = Mathf.Max(needHeight, needWidth / aspect);
        cam.fieldOfView = 34;
        float d = h * 0.5f / Mathf.Tan(cam.fieldOfView * 0.5f * Mathf.Deg2Rad);
        const float pitch = 7;
        float ground = Portrait ? 0.27f : 0.21f; // orol sathi ekranning shu balandligida
        camHome = new Vector3(0, h * (0.5f - ground) + d * Mathf.Sin(pitch * Mathf.Deg2Rad), -d * Mathf.Cos(pitch * Mathf.Deg2Rad));
        cam.transform.SetPositionAndRotation(camHome, Quaternion.Euler(pitch, 0, 0));
        var a = OnPlane(new Vector2(0, 0));
        var b = OnPlane(new Vector2(1, 1));
        if (rays != null) rays.localPosition = OnPlane(new Vector2(0, 1)) + new Vector3(-1.5f, 2.2f, 3); // quyosh chap yuqorida
        View = Rect.MinMaxRect(-Mathf.Min(Mathf.Abs(a.x), Mathf.Abs(b.x)), a.y, Mathf.Min(Mathf.Abs(a.x), Mathf.Abs(b.x)), b.y);
    }

    public Vector3 OnPlane(Vector2 viewport)
    {
        var ray = cam.ViewportPointToRay(viewport);
        return ray.GetPoint(-ray.origin.z / ray.direction.z);
    }

    public void Shake(float power) => shake = power;

    void Update()
    {
        float t = Time.time;
        foreach (var f in floating)
            f.t.localPosition = f.home + Vector3.up * (Mathf.Sin(t * f.speed + f.phase) * 0.35f);
        foreach (var c in clouds)
        {
            var p = c.t.localPosition;
            p.x += c.speed * Time.deltaTime;
            if (p.x > 32) p.x = -32;
            c.t.localPosition = p;
        }
        shake = Mathf.MoveTowards(shake, 0, Time.deltaTime * 0.6f);
        cam.transform.position = camHome + new Vector3(Mathf.Sin(t * 0.23f) * (Portrait ? 0.10f : 0.28f) + Mathf.Sin(t * 61) * shake * 0.35f, Mathf.Sin(t * 0.31f) * 0.14f + Mathf.Sin(t * 47) * shake * 0.2f, 0);
    }
}
