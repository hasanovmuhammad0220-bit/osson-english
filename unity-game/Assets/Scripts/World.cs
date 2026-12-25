using System.Collections.Generic;
using UnityEngine;

/// <summary>Orqa manzara: osmondagi orollar, daraxtlar, uycha va bulutlar. Kamera ekran shakliga moslashadi.</summary>
public class World : MonoBehaviour
{
    static readonly Color Grass = Hex("6FCB4B"), GrassDark = Hex("4AA53A"), Earth = Hex("B9794A"), Stone = Hex("8C6A6E"), StoneDark = Hex("6A5470");
    static readonly Color Leaf = Hex("3FB65A"), LeafLight = Hex("7ED957"), Blossom = Hex("FF9EBB"), Trunk = Hex("9A6238"), Cream = Hex("FFF3DC"), Roof = Hex("F2545B"), Gold = Hex("FFC83D"), Blue = Hex("3B82F6");

    Material soft;
    Camera cam;
    readonly List<(Transform t, Vector3 home, float speed, float phase)> floating = new List<(Transform, Vector3, float, float)>();
    readonly List<(Transform t, float speed)> clouds = new List<(Transform, float)>();
    float shake;
    Vector3 camHome;

    /// <summary>Buyumlar tushadigan tekislikdagi (z = 0) ko'rinadigan maydon.</summary>
    public Rect View { get; private set; }
    public bool Portrait { get; private set; }

    public static Color Hex(string h) => ColorUtility.TryParseHtmlString("#" + h, out var c) ? c : Color.magenta;

    public void Create(Shader softShader, Camera camera)
    {
        cam = camera;
        soft = new Material(softShader);
        soft.SetFloat("_Gloss", 0.12f);
        soft.SetFloat("_Rim", 0.22f);
        var white = new Material(soft);
        white.SetFloat("_Glow", 0.28f);
        white.SetFloat("_Gloss", 0f);

        MainIsland();
        Island(new Vector3(-7.5f, 6.0f, 17), 2.3f, 11, 0);
        Island(new Vector3(7.2f, 10.5f, 24), 2.6f, 23, 1);
        Island(new Vector3(-15.5f, 7.6f, 26), 3.4f, 37, 1);
        Island(new Vector3(16.5f, 4.2f, 20), 3.0f, 51, 0);
        Island(new Vector3(1.5f, 15.5f, 36), 2.4f, 67, 2);

        var rnd = new System.Random(5);
        for (int i = 0; i < 13; i++)
        {
            var m = new MeshMaker();
            int puffs = 5 + rnd.Next(4);
            for (int p = 0; p < puffs; p++)
            {
                float x = (p - (puffs - 1) * 0.5f) * 0.95f, mid = 1 - Mathf.Abs(x) / (puffs * 0.62f);
                float r = 0.55f + 0.85f * mid + (float)rnd.NextDouble() * 0.3f;
                m.Ball(new Vector3(x, r * 0.45f, (float)rnd.NextDouble() * 0.8f), new Vector3(r, r * 0.82f, r), Color.white, 18);
            }
            var c = Spawn("Bulut", m.Build("Bulut"), white, transform, false);
            float z = 14 + (float)rnd.NextDouble() * 34;
            c.localPosition = new Vector3(((float)rnd.NextDouble() - 0.5f) * 56, -6 + (float)rnd.NextDouble() * 25, z);
            c.localScale = Vector3.one * (0.7f + (float)rnd.NextDouble() * 0.9f);
            clouds.Add((c, 0.12f + (float)rnd.NextDouble() * 0.22f));
        }
        Fit();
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

    static void Ground(MeshMaker m, float r, float depth, float seed)
    {
        // Tepasi o't, cheti yumaloq, pasti toraygan qoya
        m.Lathe(Vector3.zero, new[] { new Vector2(0, 0.16f), new Vector2(r * 0.35f, 0.14f), new Vector2(r * 0.7f, 0.07f), new Vector2(r * 0.93f, 0), new Vector2(r, -0.14f), new Vector2(r * 1.01f, -0.32f), new Vector2(r * 0.95f, -0.46f) },
            new[] { Grass, Grass, Grass, Grass, Grass, GrassDark, GrassDark }, 56, 0.10f, seed);
        m.Lathe(Vector3.zero, new[] { new Vector2(r * 0.95f, -0.40f), new Vector2(r * 0.88f, -depth * 0.25f), new Vector2(r * 0.70f, -depth * 0.45f), new Vector2(r * 0.48f, -depth * 0.68f), new Vector2(r * 0.22f, -depth * 0.88f), new Vector2(0, -depth) },
            new[] { Earth, Earth, Stone, Stone, StoneDark, StoneDark }, 56, 0.16f, seed);
    }

    static void Tree(MeshMaker m, Vector3 at, float s, Color leaf)
    {
        m.Lathe(at, new[] { new Vector2(0.17f * s, -0.1f), new Vector2(0.11f * s, 0.4f * s), new Vector2(0.09f * s, 1.0f * s) }, new[] { Trunk, Trunk, Trunk }, 10);
        m.Ball(at + new Vector3(0, 1.35f, 0) * s, new Vector3(0.62f, 0.58f, 0.62f) * s, leaf);
        m.Ball(at + new Vector3(0.38f, 1.08f, -0.12f) * s, new Vector3(0.42f, 0.38f, 0.42f) * s, leaf);
        m.Ball(at + new Vector3(-0.40f, 1.12f, 0.05f) * s, new Vector3(0.44f, 0.40f, 0.44f) * s, leaf);
        m.Ball(at + new Vector3(0.08f, 1.78f, 0) * s, new Vector3(0.40f, 0.36f, 0.40f) * s, Color.Lerp(leaf, Color.white, 0.18f));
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
        Ground(m, 8.2f, 6.5f, 3);
        Tree(m, new Vector3(-5.9f, 0.05f, 1.2f), 1.25f, Leaf);
        Tree(m, new Vector3(5.9f, 0.05f, 1.6f), 1.4f, Blossom);
        Tree(m, new Vector3(-4.2f, 0.08f, 4.4f), 1.1f, LeafLight);
        Tree(m, new Vector3(3.8f, 0.08f, 5.0f), 1.05f, Leaf);
        Tree(m, new Vector3(-1.9f, 0.10f, 5.4f), 0.95f, Blossom);
        Tree(m, new Vector3(1.5f, 0.10f, 5.8f), 1.15f, LeafLight);
        Books(m, new Vector3(-2.55f, 0.12f, 1.9f));
        Bush(m, new Vector3(2.5f, 0.12f, 2.6f), 1.1f, Leaf);
        Bush(m, new Vector3(-4.6f, 0.08f, -0.4f), 0.95f, LeafLight);
        Bush(m, new Vector3(4.7f, 0.06f, -0.6f), 0.9f, Leaf);
        m.Ball(new Vector3(3.6f, 0.12f, 0.6f), new Vector3(0.42f, 0.28f, 0.36f), Hex("B8B4C6"));
        m.Ball(new Vector3(4.0f, 0.08f, 0.3f), new Vector3(0.24f, 0.17f, 0.22f), Hex("CFCBDA"));
        var rnd = new System.Random(9);
        var petals = new[] { Color.white, Hex("FF7BA5"), Hex("FFD84D"), Hex("B58CFF") };
        for (int i = 0; i < 34; i++)
        {
            float a = (float)rnd.NextDouble() * Mathf.PI * 2, r = 1.2f + (float)rnd.NextDouble() * 5.6f;
            Flower(m, new Vector3(Mathf.Cos(a) * r, 0.08f, Mathf.Sin(a) * r * 0.8f), petals[i % petals.Length]);
        }
        Spawn("Asosiy orol", m.Build("Asosiy orol"), soft, transform, true);
    }

    void Island(Vector3 at, float r, float seed, int kind)
    {
        var m = new MeshMaker();
        Ground(m, r, r * 1.25f, seed);
        if (kind == 0) { House(m, new Vector3(0.2f, 0.12f, 0), r * 0.42f); Tree(m, new Vector3(-r * 0.6f, 0.05f, 0.2f), r * 0.42f, Leaf); Bush(m, new Vector3(r * 0.62f, 0.05f, -0.3f), 0.9f, LeafLight); }
        else if (kind == 1) { Tree(m, new Vector3(-r * 0.35f, 0.1f, 0), r * 0.5f, Blossom); Tree(m, new Vector3(r * 0.4f, 0.1f, 0.3f), r * 0.4f, LeafLight); Bush(m, new Vector3(0.1f, 0.12f, -r * 0.5f), 0.9f, Leaf); }
        else { Tree(m, new Vector3(0, 0.1f, 0), r * 0.6f, Leaf); }
        var t = Spawn("Orol", m.Build("Orol"), soft, transform, false);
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
        cam.transform.position = camHome + new Vector3(Mathf.Sin(t * 0.23f) * 0.12f + Mathf.Sin(t * 61) * shake * 0.35f, Mathf.Sin(t * 0.31f) * 0.08f + Mathf.Sin(t * 47) * shake * 0.2f, 0);
    }
}
