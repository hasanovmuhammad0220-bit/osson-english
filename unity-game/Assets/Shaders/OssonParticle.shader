// Zarracha: yumaloq yorug' nuqta (rasm faylisiz), rangi ParticleSystem'dan.
Shader "Osson/Particle"
{
    SubShader
    {
        Tags { "RenderPipeline"="UniversalPipeline" "RenderType"="Transparent" "Queue"="Transparent+5" }
        Pass
        {
            Tags { "LightMode"="UniversalForward" }
            Blend SrcAlpha OneMinusSrcAlpha
            ZWrite Off Cull Off
            HLSLPROGRAM
            #pragma vertex vert
            #pragma fragment frag
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"
            struct Attributes { float4 positionOS : POSITION; float2 uv : TEXCOORD0; half4 color : COLOR; };
            struct Varyings { float4 positionCS : SV_POSITION; float2 uv : TEXCOORD0; half4 color : COLOR; };
            Varyings vert(Attributes v) { Varyings o; o.positionCS = TransformObjectToHClip(v.positionOS.xyz); o.uv = v.uv * 2 - 1; o.color = v.color; return o; }
            half4 frag(Varyings i) : SV_Target
            {
                half r = length(i.uv);
                half a = 1 - smoothstep(0.82, 1.0, r);
                half3 c = i.color.rgb + 0.35 * (1 - smoothstep(0.0, 0.5, length(i.uv - half2(-0.3, 0.35))));
                return half4(c, a * i.color.a);
            }
            ENDHLSL
        }
    }
}
