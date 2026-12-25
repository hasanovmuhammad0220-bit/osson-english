// Yumshoq bulut: chetlari notekis ko'pikdek, tepasi quyoshda oq, pasti ko'kish soyada.
Shader "Osson/Cloud"
{
    Properties { _MainTex ("Momiq", 2D) = "white" {} }
    SubShader
    {
        Tags { "RenderPipeline"="UniversalPipeline" "RenderType"="Transparent" "Queue"="Transparent-80" }
        Pass
        {
            Tags { "LightMode"="UniversalForward" }
            Blend SrcAlpha OneMinusSrcAlpha
            ZWrite Off Cull Off
            HLSLPROGRAM
            #pragma vertex vert
            #pragma fragment frag
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"
            TEXTURE2D(_MainTex); SAMPLER(sampler_MainTex);
            CBUFFER_START(UnityPerMaterial)
                float4 _MainTex_ST;
            CBUFFER_END
            struct Attributes { float4 positionOS : POSITION; float2 uv : TEXCOORD0; half4 color : COLOR; };
            struct Varyings { float4 positionCS : SV_POSITION; float2 uv : TEXCOORD0; half4 color : COLOR; };
            Varyings vert(Attributes v) { Varyings o; o.positionCS = TransformObjectToHClip(v.positionOS.xyz); o.uv = v.uv; o.color = v.color; return o; }
            half4 frag(Varyings i) : SV_Target
            {
                half2 t = SAMPLE_TEXTURE2D(_MainTex, sampler_MainTex, i.uv).ra; // r — yorug'lik, a — shakl
                half3 c = lerp(half3(0.62, 0.78, 0.98), half3(1.0, 0.985, 0.95), saturate(t.x * 0.8 + i.color.r * 1.1 - 0.62));
                return half4(c, t.y * i.color.a);
            }
            ENDHLSL
        }
    }
}
