namespace Sia262.Engine;

/// <summary>
/// Querkraftwiderstand GZT nach SIA 262:2025 (exakte Fundstellen werden bei Implementierung ergänzt).
/// </summary>
public static class Querkraft
{
    /// <summary>Grössenbeiwert k_g = max(1.2 ; 48/(16 + D_max·(60/f_ck)²) [-].</summary>
    /// <example>D_max = 32 mm, f_ck = 25 MPa → 1.2</example>
    public static double Kg(double dMax, double fck) => Math.Max(1.2, 48.0 / (16.0 + dMax * Math.Pow(60.0 / fck, 2)));

    /// <summary>Beiwert k_d = 1/(1 + (f_yd/E_s)·d·k_g) [-].</summary>
    /// <example>f_yd = 435, E_s = 205'000, d = 155, k_g = 1.2 → 0.717</example>
    public static double Kd(double fyd, double es, double d, double kg) => 1.0 / (1.0 + (fyd / es) * d * kg);

    /// <summary>Querkraftwiderstand der Platte v_Rd,Platte = k_d·τ_cd·d [kN/m].</summary>
    /// <example>k_d = 0.717, τ_cd = 1.0 MPa, d = 155 mm → 111.1 kN/m</example>
    public static double VRdPlatte(double kd, double tauCd, double d) => kd * tauCd * d;

    /// <summary>Dehnungsparameter ε1 = ε_x + (ε_x + 0.002)·cot²α mit ε_x = 0.5·f_yd/E_s [-].</summary>
    /// <example>f_yd = 435, E_s = 205'000, α = 45° → 0.004122</example>
    public static double Eps1(double fyd, double es, double alphaDeg)
    {
        double epsX = 0.5 * fyd / es;
        double cot = 1.0 / Math.Tan(alphaDeg * Math.PI / 180.0);
        return epsX + (epsX + 0.002) * cot * cot;
    }

    /// <summary>Beiwert k_c = 1/(1.2 + 55·ε1) [-].</summary>
    /// <example>ε1 = 0.004122 → 0.701</example>
    public static double Kc(double eps1) => 1.0 / (1.2 + 55.0 * eps1);

    /// <summary>Querkraftwiderstand Beton v_Rd,c = k_c·f_cd·z·sinα·cosα [kN/m].</summary>
    /// <example>k_c = 0.701, f_cd = 16.5, z = 139.5, α = 45° → 806.7 kN/m</example>
    public static double VRdc(double kc, double fcd, double z, double alphaDeg)
    {
        double alpha = alphaDeg * Math.PI / 180.0;
        return kc * fcd * z * Math.Sin(alpha) * Math.Cos(alpha);
    }

    /// <summary>Schubbewehrungsquerschnitt a_sw = (π·φ_w²/4)·(1000/s_w)·(1000/s_w) [cm²/m²].</summary>
    /// <example>φ_w = 10 mm, s_w = 200 mm → 19.63 cm²/m²</example>
    public static double Asw(double phiW, double sw) => Math.PI * Math.Pow(phiW / 2.0, 2) / 100.0 * (1000.0 / sw) * (1000.0 / sw);

    /// <summary>Querkraftwiderstand mit Schubbewehrung v_Rd,s = a_sw·100·z·f_yd·cotα/10⁶ [kN/m].</summary>
    /// <example>a_sw = 19.63 cm²/m², z = 139.5 mm, f_yd = 435, α = 45° → 119.1 kN/m</example>
    public static double VRds(double asw, double z, double fyd, double alphaDeg)
    {
        double cot = 1.0 / Math.Tan(alphaDeg * Math.PI / 180.0);
        return asw * 100.0 * z * fyd * cot / 1e6;
    }
}
