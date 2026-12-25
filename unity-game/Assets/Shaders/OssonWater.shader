// Suv: _Fall = 1 sharshara (pastga oqadi), 0 hovuz (jimirlaydi). Hammasi formulada, rasm fayli yo'q.
Shader "Osson/Water"
{
    Properties { _Fall ("Sharshara", Range(0,1)) = 0 }
    SubShader
    {
        Tags { "RenderPipeline"="UniversalPipeline" "RenderType"="Transparent" "Queue"="Transparent-60" }
        Pass
        {
            Tags { "LightMode"="UniversalForward" }
            Blend SrcAlpha OneMinusSrcAlpha
            ZWrite Off Cull Off
            HLSLPROGRAM
            #pragma vertex vert
            #pragma fragment frag
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"
            CBUFFER_START(UnityPerMaterial)
                float _Fall;
            CBUFFER_END
            struct Attributes { float4 positionOS : POSITION; half4 color : COLOR; };
            struct Varyings { float4 positionCS : SV_POSITION; float2 uv : TEXCOORD0; };
            // uv mesh rangida keladi: r — ko'ndalang (yoki markazdan uzoqlik), g — bo'ylab (yoki burchak)
            Varyings vert(Attributes v) { Varyings o; o.positionCS = TransformObjectToHClip(v.positionOS.xyz); o.uv = v.color.rg; return o; }
            float hash(float2 p) { return frac(sin(dot(p, float2(12.99, 78.23))) * 437.58); }
            float noise(float2 p)
            {
                float2 i = floor(p), f = frac(p); f = f * f * (3 - 2 * f);
                return lerp(lerp(hash(i), hash(i + float2(1, 0)), f.x), lerp(hash(i + float2(0, 1)), hash(i + 1), f.x), f.y);
            }
            half4 frag(Varyings i) : SV_Target
            {
                float t = _Time.y;
                if (_Fall > 0.5)
                {
                    float n = noise(float2(i.uv.x * 11, i.uv.y * 3.0 - t * 1.6)) * 0.6 + noise(float2(i.uv.x * 23, i.uv.y * 7.0 - t * 2.6)) * 0.4;
                    half edge = smoothstep(0, 0.16, i.uv.x) * smoothstep(0, 0.16, 1 - i.uv.x);
                    half foam = smoothstep(0.52, 0.78, n) + (1 - edge) * 0.4;
                    half3 c = lerp(half3(0.25, 0.68, 0.95), half3(1, 1, 1), saturate(foam));
                    half a = edge * 0.92 * (1 - smoothstep(0.45, 1.0, i.uv.y + (n - 0.5) * 0.35));
                    return half4(c, a);
                }
                float ang = i.uv.y * 6.2831;
                float2 p = i.uv.x * float2(cos(ang), sin(ang));
                float w = noise(p * 5 + t * 0.35) + noise(p * 9 - t * 0.5);
                half spark = smoothstep(0.045, 0.0, abs(w - 1.0));
                half3 c = lerp(half3(0.10, 0.58, 0.88), half3(0.45, 0.90, 0.95), i.uv.x * i.uv.x);
                c += spark * 0.55 + smoothstep(0.90, 0.97, i.uv.x + sin(t * 1.5 + ang * 3) * 0.01) * 0.6;
                return half4(c, 0.93);
            }
            ENDHLSL
        }
    }
}
