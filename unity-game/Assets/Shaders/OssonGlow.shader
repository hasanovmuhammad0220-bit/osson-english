// Yorug'lik: quyosh nurlari, kamalak, buyum izi. Rang va shaffoflik mesh cho'qqilaridan.
Shader "Osson/Glow"
{
    Properties { _Tint ("Rang", Color) = (1,1,1,1) _Power ("Kuch", Range(0,3)) = 1 _Pulse ("Miltirash", Range(0,1)) = 0 }
    SubShader
    {
        Tags { "RenderPipeline"="UniversalPipeline" "RenderType"="Transparent" "Queue"="Transparent" }
        Pass
        {
            Tags { "LightMode"="UniversalForward" }
            Blend One One
            ZWrite Off Cull Off
            HLSLPROGRAM
            #pragma vertex vert
            #pragma fragment frag
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"
            CBUFFER_START(UnityPerMaterial)
                half4 _Tint; half _Power; half _Pulse;
            CBUFFER_END
            struct Attributes { float4 positionOS : POSITION; half4 color : COLOR; };
            struct Varyings { float4 positionCS : SV_POSITION; half4 color : COLOR; };
            Varyings vert(Attributes v)
            {
                Varyings o;
                o.positionCS = TransformObjectToHClip(v.positionOS.xyz);
                o.color = v.color;
                o.color.a *= 1.0 - _Pulse * (0.5 + 0.5 * sin(_Time.y * 0.7 + v.positionOS.x * 0.8));
                return o;
            }
            half4 frag(Varyings i) : SV_Target { return half4(i.color.rgb * _Tint.rgb * i.color.a * _Power, 0); }
            ENDHLSL
        }
    }
}
