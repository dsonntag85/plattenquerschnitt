namespace Sia262.Engine;

/// <summary>Diskrete Bewehrungslage. Oben: d = Abstand; Unten: d = h - Abstand.</summary>
public record Bewehrungslage(int Anzahl, double Ds, double Abstand, bool Oben)
{
    /// <summary>Lagedistanz d [mm] vom oberen Querschnittsrand.</summary>
    public double D(double h) => Oben ? Abstand : h - Abstand;

    /// <summary>Querschnittsflaeche der Lage A_s = n·π·d_s²/4 [mm²].</summary>
    public double As => Anzahl * Math.PI * Ds * Ds / 4.0;
}

/// <summary>Duktilitätsklassen des Betonstahls nach SIA 262.</summary>
public enum Duktilitaetsklasse { A, B, C }

/// <summary>Baustoffkennwerte. Langzeit: Phi > 0 und EpsCs < 0; Kurzzeit: Phi = 0, EpsCs = 0.</summary>
public record BetonMaterialien(double Fcd, double Fct, double Fsd, double Es, double Phi, double EpsCs)
{
    /// <summary>f_ck = 1.5·f_cd [N/mm²].</summary>
    public double Fck => 1.5 * Fcd;

    /// <summary>f_cm = f_ck + 8 [N/mm²].</summary>
    public double Fcm => Fck + 8.0;

    /// <summary>E_cm = 10000·f_cm^(1/3) [N/mm²].</summary>
    public double Ecm => 10000.0 * Math.Pow(Fcm, 1.0 / 3.0);

    /// <summary>Effektiver Betonmodul E_c,eff = E_cm/(1+φ) [N/mm²].</summary>
    public double Eceff => Ecm / (1.0 + Phi);

    /// <summary>Strahllimit-Dehnung ε_sd = f_sd/E_s [-].</summary>
    public double EpsSd => Fsd / Es;

    /// <summary>Duktilitätsklasse (Standard B).</summary>
    public Duktilitaetsklasse Duktilitaet { get; init; } = Duktilitaetsklasse.B;

    /// <summary>Zugfestigkeit im Bruch f_td [N/mm²]: Verfestigung wird nicht berücksichtigt, f_td = f_sd für alle Duktilitätsklassen.</summary>
    public double Ftd => Fsd;

    /// <summary>Grenzdehnung Stahl ε_ud [-]: A = 0.025, B/ohne = 0.045, C = 0.065.</summary>
    public double EpsUd => Duktilitaet switch
    {
        Duktilitaetsklasse.A => 0.025,
        Duktilitaetsklasse.C => 0.065,
        _ => 0.045
    };

    /// <summary>Gestreckte Betonstauchung ε_c1,eff = ε_c1d·(1+φ) mit ε_c1d = -0.002 [-].</summary>
    public double EpsC1eff => -0.002 * (1.0 + Phi);

    /// <summary>Grenzstauchung Beton ε_c2d = -0.003 [-].</summary>
    public double EpsC2d => -0.003;
}

/// <summary>Ergebnisse von Zustand I (ungerissener Querschnitt) und Rissmoment.</summary>
public record ZustandIResultat(double Ai, double Zsi, double Ii, double Wiu, double Eceff, double Mcr, double ChiIcr);

/// <summary>
/// Momenten-Krümmungs-Beziehung (M-χ) nach SIA 262 / Zilch &amp; Zehetmaier.
/// Spec: docs/m-k-beziehung.md. Normalkraft N_Ed = 0 (reine Biegung).
/// </summary>
public static class MChi
{
    /// <summary>
    /// Schritt 1: Ideelle Querschnittswerte und Rissmoment des ungerissenen Zustands I.
    /// α_e = E_s/E_c,eff; A_i, z_s,i, I_i, W_iu; M_cr = (f_ct - σ_c,cs)·W_iu/10⁶ [kNm];
    /// χ_I,cr = M_cr·10⁶/(E_c,eff·I_i)·1000 [1/m].
    /// </summary>
    public static ZustandIResultat ZustandI(double b, double h, IReadOnlyList<Bewehrungslage> lagen, BetonMaterialien material)
    {
        double alphaE = material.Es / material.Eceff;

        double ai = b * h;
        double zzaehler = b * h * (h / 2.0);
        foreach (var lage in lagen)
        {
            ai += (alphaE - 1.0) * lage.As;
            zzaehler += (alphaE - 1.0) * lage.As * lage.D(h);
        }
        double zsi = zzaehler / ai;

        double ii = b * Math.Pow(h, 3) / 12.0 + b * h * Math.Pow(h / 2.0 - zsi, 2);
        foreach (var lage in lagen)
        {
            ii += (alphaE - 1.0) * lage.As * Math.Pow(lage.D(h) - zsi, 2);
        }

        double wiu = ii / (h - zsi);

        // Kurzzeit (EpsCs = 0): kein Schwindzwang, σ_c,cs = 0; N_Ed = 0.
        double sigCs = 0.0;
        double mcr = (material.Fct - sigCs) * wiu / 1e6;
        double chiIcr = (mcr * 1e6) / (material.Eceff * ii) * 1000.0;

        return new ZustandIResultat(ai, zsi, ii, wiu, material.Eceff, mcr, chiIcr);
    }

    /// <summary>Spannungs-Dehnungs-Linie Beton (Zustand II) [N/mm²]: Zug = 0, Parabel, dann Rechteck -f_cd.</summary>
    public static double SigmaBeton(double epsC, BetonMaterialien material)
    {
        if (epsC >= 0.0) return 0.0;
        if (epsC <= material.EpsC1eff) return -material.Fcd;
        double ratio = epsC / material.EpsC1eff;
        return -material.Fcd * (1.0 - Math.Pow(1.0 - ratio, 2));
    }

    /// <summary>Spannungs-Dehnungs-Linie Betonstahl [N/mm²]: elastisch bis ε_sd, danach Plateau ±f_sd (keine Verfestigung, auch in der M-χ-Beziehung).</summary>
    public static double SigmaStahl(double epsS, BetonMaterialien material)
    {
        double epsSd = material.EpsSd;
        if (Math.Abs(epsS) <= epsSd) return material.Es * epsS;
        return epsS < 0.0 ? -material.Fsd : material.Fsd;
    }

    /// <summary>Ergebnis der Schnittgrössenintegration: N_int [kN], M_int [kNm], χ [1/mm], x [mm].</summary>
    public record Schnittgroessen(double Nint, double Mint, double Chi, double X);

    /// <summary>
    /// Schritt 2: Schnittgrössenintegration bei gegebener Dehnungsebene (ε_oben, ε_unten).
    /// Beton in 120 Lamellen; Stahlkraft abzüglich verdrängter Betonfläche;
    /// Momente um die Schwerachse (z - h/2). N_Ed = 0 wird in Schritt 3 per Bisektion erreicht.
    /// </summary>
    public static Schnittgroessen SchnittgroessenIntegration(double b, double h, IReadOnlyList<Bewehrungslage> lagen, BetonMaterialien material, double epsOben, double epsUnten, int lamellen = 120)
    {
        double dEps = epsUnten - epsOben;
        double chi = dEps / h;
        double x = Math.Abs(dEps) < 1e-12
            ? (epsOben < 0.0 ? h : 0.0)
            : Math.Clamp(h * (-epsOben) / dEps, 0.0, h);
        double dz = h / lamellen;
        double nInt = 0.0;
        double mInt = 0.0;

        for (int k = 0; k < lamellen; k++)
        {
            double zk = (k + 0.5) * dz;
            double eps = epsOben + chi * zk - material.EpsCs;
            double fc = SigmaBeton(eps, material) * b * dz;
            nInt += fc;
            mInt += fc * (zk - h / 2.0);
        }

        foreach (var lage in lagen)
        {
            double d = lage.D(h);
            double eps = epsOben + chi * d;
            double fs = (SigmaStahl(eps, material) - SigmaBeton(eps, material)) * lage.As;
            nInt += fs;
            mInt += fs * (d - h / 2.0);
        }

        return new Schnittgroessen(nInt / 1000.0, mInt / 1e6, chi, x);
    }

    /// <summary>Ergebnis des Bruchzustands (ULS): M_Rd [kNm], x_u [mm], χ_II,u [1/mm] (intern), t und Restgrössen.</summary>
    public record BruchzustandResultat(double MRd, double Xu, double ChiIIu, double T, double Nint, double Mint);

    /// <summary>
    /// Dehnungen am parametriierten Grenzdehnungsbereich t ∈ [0,1]:
    /// t = 0 reines Zugversagen (ε_oben = ε_unten = ε_ud),
    /// t = 0.5 Biegezug (ε_oben = ε_c2d, ε_unten = ε_ud),
    /// t = 1 reines Druckversagen (ε_oben = ε_unten = ε_c1,eff).
    /// </summary>
    private static void Dehnungen(double t, BetonMaterialien material, out double epsOben, out double epsUnten)
    {
        const double tMitte = 0.5;
        if (t <= tMitte)
        {
            double s = t / tMitte;
            epsUnten = material.EpsUd;
            epsOben = material.EpsUd + (material.EpsC2d - material.EpsUd) * s;
        }
        else
        {
            double s = (t - tMitte) / (1.0 - tMitte);
            epsOben = material.EpsC2d + (material.EpsC1eff - material.EpsC2d) * s;
            epsUnten = material.EpsUd + (material.EpsC1eff - material.EpsUd) * s;
        }
    }

    /// <summary>
    /// Schritt 3: Bruchzustand (ULS). Bisektion (60 Iterationen) über t ∈ [0,1], bis N_int(t) = N_Ed = 0.
    /// Daraus folgen Bruchmoment M_Rd, Bruchnulllinie x_u und nackte Bruchkrümmung χ_II,u.
    /// </summary>
    public static BruchzustandResultat Bruchzustand(double b, double h, IReadOnlyList<Bewehrungslage> lagen, BetonMaterialien material, int iterationen = 60)
    {
        Dehnungen(0.0, material, out double eo0, out double eu0);
        var sg0 = SchnittgroessenIntegration(b, h, lagen, material, eo0, eu0);
        Dehnungen(1.0, material, out double eo1, out double eu1);
        var sg1 = SchnittgroessenIntegration(b, h, lagen, material, eo1, eu1);
        if (sg0.Nint < 0.0 || sg1.Nint > 0.0)
            throw new InvalidOperationException("N_Ed = 0 liegt ausserhalb des parametriierten Grenzdehnungsbereichs.");

        double tLow = 0.0, tHigh = 1.0;
        for (int i = 0; i < iterationen; i++)
        {
            double t = (tLow + tHigh) / 2.0;
            Dehnungen(t, material, out double epsOben, out double epsUnten);
            var sg = SchnittgroessenIntegration(b, h, lagen, material, epsOben, epsUnten);
            if (sg.Nint > 0.0) tLow = t; else tHigh = t;
        }

        double tLoesung = (tLow + tHigh) / 2.0;
        Dehnungen(tLoesung, material, out double eo, out double eu);
        var ergebnis = SchnittgroessenIntegration(b, h, lagen, material, eo, eu);
        return new BruchzustandResultat(ergebnis.Mint, ergebnis.X, ergebnis.Chi, tLoesung, ergebnis.Nint, ergebnis.Mint);
    }

    /// <summary>
    /// Zustand bei gegebener Krümmung χ [1/mm]: ε_oben wird per Bisektion so bestimmt, dass N_int = 0 (N_Ed = 0).
    /// Mit der Nulllinie x gilt ε_oben = −χ·x und ε_unten = χ·(h−x); die Dehnungsverteilung ist linear: ε(z) = χ·(z−x).
    /// Rückgabe: ε_oben und die integrierten Schnittgrössen.
    /// </summary>
    private static (double EpsOben, Schnittgroessen Sg) ZustandBeiChi(double b, double h, IReadOnlyList<Bewehrungslage> lagen, BetonMaterialien material, double chi, int bisektionsIterationen)
    {
        Schnittgroessen Integrieren(double epsOben) =>
            SchnittgroessenIntegration(b, h, lagen, material, epsOben, epsOben + chi * h);

        double low = material.EpsC1eff;
        double high = material.EpsUd;
        var sgLow = Integrieren(low);
        var sgHigh = Integrieren(high);

        int guard = 0;
        while (sgLow.Nint > 0.0 && guard++ < 200)
        {
            high = low; sgHigh = sgLow;
            low -= 0.01;
            sgLow = Integrieren(low);
        }
        guard = 0;
        while (sgHigh.Nint < 0.0 && guard++ < 200)
        {
            low = high; sgLow = sgHigh;
            high += 0.01;
            sgHigh = Integrieren(high);
        }

        for (int j = 0; j < bisektionsIterationen; j++)
        {
            double mid = (low + high) / 2.0;
            var sgMid = Integrieren(mid);
            if (sgMid.Nint > 0.0) high = mid; else low = mid;
        }

        double epsObenLoesung = (low + high) / 2.0;
        return (epsObenLoesung, Integrieren(epsObenLoesung));
    }

    /// <summary>Punkt der M-χ-Kurve: χ [1/m], M [kNm].</summary>
    public record KurvenPunkt(double ChiProMeter, double M);

    /// <summary>M-χ-Kurve mit Fliesspunkt (M_y, χ_y) und zugehörigem Bruchzustand.</summary>
    public record MChiKurve(IReadOnlyList<KurvenPunkt> Punkte, KurvenPunkt? Fliesspunkt, BruchzustandResultat Bruch);

    /// <summary>
    /// Schritt 4: Punktweise M-χ-Kurve und Fliesspunkt.
    /// Der Krümmungsbereich χ_II wird in `schritte` äquidistante Schritte unterteilt;
    /// für jedes χ wird per Bisektion über ε_oben (mit ε_unten = ε_oben + χ·h) der Zustand mit N_int = 0 gesucht.
    /// Fliesspunkt: erster Schritt, in dem die unterste Zugbewehrungslage ε_s >= ε_sd erreicht.
    /// </summary>
    public static MChiKurve Kurve(double b, double h, IReadOnlyList<Bewehrungslage> lagen, BetonMaterialien material, int schritte = 50, int bisektionsIterationen = 60)
    {
        var bruch = Bruchzustand(b, h, lagen, material);
        double chiU = bruch.ChiIIu; // [1/mm]
        double dZug = lagen.Where(l => !l.Oben).Select(l => l.D(h)).DefaultIfEmpty(double.NaN).Max();

        var punkte = new List<KurvenPunkt>(schritte + 1);
        KurvenPunkt? fliess = null;

        for (int i = 0; i <= schritte; i++)
        {
            double chi = chiU * i / schritte;
            var (epsObenLoesung, sgLoesung) = ZustandBeiChi(b, h, lagen, material, chi, bisektionsIterationen);
            punkte.Add(new KurvenPunkt(chi * 1000.0, sgLoesung.Mint));

            if (fliess is null && !double.IsNaN(dZug))
            {
                double epsS = epsObenLoesung + chi * dZug;
                if (epsS >= material.EpsSd)
                    fliess = new KurvenPunkt(chi * 1000.0, sgLoesung.Mint);
            }
        }

        return new MChiKurve(punkte, fliess, bruch);
    }

    /// <summary>
    /// Ergebnis der M-χ-Berechnung mit Tension Stiffening und Kennwerten.
    /// Punkte/Bruchpunkt/Fliesspunkt: χ [1/m], M [kNm]; Mukappa = χ_u/χ_y; XuProDmax = x_u/d_max.
    /// </summary>
    public record MChiErgebnis(
        IReadOnlyList<KurvenPunkt> Punkte,
        KurvenPunkt? Fliesspunkt,
        KurvenPunkt Bruchpunkt,
        double Mcr, double ChiCr,
        double My, double ChiY,
        double MRd, double ChiU,
        double Mukappa,
        double Xu, double XuProDmax);

    /// <summary>
    /// Schritt 5: Tension Stiffening nach Zilch &amp; Zehetmaier.
    /// Für M_i &lt;= M_cr gilt Zustand I: χ_m = χ_I(M_i).
    /// Für M_i &gt; M_cr: ζ = 1 - β·(M_cr/M_i)² und χ_m = (1-ζ)·χ_I(M_i) + ζ·χ_II,i.
    /// χ_I(M_i) = M_i·10⁶/(E_c,eff·I_i)·1000 + χ_cs,I [1/m].
    /// Kurvenpunkte: (0,0) → (χ_I,cr, M_cr) → (χ_m,i, M_i) bis (χ_u,m, M_Rd).
    /// </summary>
    public static MChiErgebnis MitTensionStiffening(MChiKurve kurve, ZustandIResultat zustandI, BetonMaterialien material, IReadOnlyList<Bewehrungslage> lagen, double h, double beta = 1.0, double chiCsI = 0.0)
    {
        double ChiM(KurvenPunkt p)
        {
            double chiI = (p.M * 1e6) / (material.Eceff * zustandI.Ii) * 1000.0 + chiCsI;
            if (p.M <= zustandI.Mcr) return chiI;
            double zeta = 1.0 - beta * Math.Pow(zustandI.Mcr / p.M, 2.0);
            return (1.0 - zeta) * chiI + zeta * p.ChiProMeter;
        }

        var punkte = kurve.Punkte.Select(p => new KurvenPunkt(ChiM(p), p.M)).ToList();
        var fliess = kurve.Fliesspunkt is null
            ? (KurvenPunkt?)null
            : new KurvenPunkt(ChiM(kurve.Fliesspunkt), kurve.Fliesspunkt.M);
        var bruchPunkt = punkte[^1];
        double dMax = lagen.Select(l => l.D(h)).DefaultIfEmpty(h).Max();
        double chiY = fliess?.ChiProMeter ?? double.NaN;
        double chiU = bruchPunkt.ChiProMeter;
        double mu = chiY > 0.0 ? chiU / chiY : double.NaN;

        return new MChiErgebnis(
            punkte, fliess, bruchPunkt,
            zustandI.Mcr, zustandI.ChiIcr,
            fliess?.M ?? double.NaN, chiY,
            bruchPunkt.M, chiU,
            mu,
            kurve.Bruch.Xu, kurve.Bruch.Xu / dMax);
    }

    /// <summary>
    /// Ergebnis des Moments bei Erreichen einer Ziel-Stahlspannung σ_s,ziel (GZG, z. B. σ_s,adm).
    /// M [kNm] fuer die Querschnittsbreite b; bei b = 1000 mm entspricht M dem Moment pro Meter [kNm/m].
    /// ChiProMeter [1/m], X Nulllinie [mm], SigmaS/EpsS Stahlspannung und -dehnung in der massgebenden Zuglage,
    /// Z innerer Hebelarm z = M/T [mm], MRd Bruchmoment [kNm].
    /// ZielErreicht = false, wenn σ_s,ziel vor dem Bruch nicht erreicht wird; dann ist M auf M_Rd begrenzt.
    /// </summary>
    public record MomentBeiSigmaSResultat(double M, double ChiProMeter, double X, double SigmaS, double EpsS, double Z, double MRd, bool ZielErreicht);

    /// <summary>
    /// m_Rd,GZG aus der M-χ-Beziehung: Gesucht ist der Zustand, in dem die massgebende Zugbewehrungslage
    /// (groesste Lagedistanz d) die Zielspannung σ_s,ziel erreicht.
    /// Lineare Dehnungsverteilung um die Nulllinie x: ε(z) = χ·(z − x), also ε_s = χ·(d − x) und σ_s = SigmaStahl(ε_s).
    /// σ_s,ziel ist erreicht, wenn χ·(d − x) = ε_s,ziel; x folgt aus N_int = 0 (Bisektion über ε_oben = −χ·x).
    /// Bisektion über χ ∈ [0, χ_II,u]; am Bruchpunkt ist σ_s maximal.
    /// fSk (optional): charakteristische Streckgrenze des Stahls [N/mm²] für den GZG-Nachweis (γ_s = 1.0).
    /// Der Stahl wird dann elastisch bis f_sk angesetzt und danach bei f_sk gekappt (Duktilitätsklasse A),
    /// damit σ_s,ziel bis f_sk erreichbar ist (SIA 262, Rissbreitenbegrenzung). MRd bezieht sich auf dasselbe Material.
    /// Beispiel (Einzelstab-Streifen, b = s = 150 mm, 1 Lage Φ10, d = 165 mm, B500B):
    /// σ_s,ziel = 435 MPa → ε_s = 435/205000 = 0.002122; M und z = M/(σ_s·A_s) werden aus der Kurve interpoliert.
    /// Mit fSk = 500 ist auch σ_s,ziel = σ_s,adm = 489.7 MPa erreichbar (elastisch: ε_s = 489.7/205000 = 0.002388).
    /// </summary>
    public static MomentBeiSigmaSResultat MomentBeiStahlspannung(double b, double h, IReadOnlyList<Bewehrungslage> lagen, BetonMaterialien material, double sigmaSZiel, double? fSk = null, int bisektionsIterationen = 60)
    {
        if (sigmaSZiel <= 0.0) throw new ArgumentOutOfRangeException(nameof(sigmaSZiel), "Ziel-Stahlspannung muss positiv sein.");
        if (fSk is not null)
        {
            // GZG: Stahl elastisch bis f_sk (charakteristisch, γ_s = 1.0), danach Plateau bei f_sk.
            material = material with { Fsd = fSk.Value, Duktilitaet = Duktilitaetsklasse.A };
        }
        double dZug = lagen.Where(l => !l.Oben).Select(l => l.D(h)).DefaultIfEmpty(double.NaN).Max();
        if (double.IsNaN(dZug))
            throw new InvalidOperationException("Keine Zugbewehrungslage (Oben = false) vorhanden.");
        double asZug = lagen.Where(l => !l.Oben && Math.Abs(l.D(h) - dZug) < 1e-9).Sum(l => l.As);

        var bruch = Bruchzustand(b, h, lagen, material);
        double chiU = bruch.ChiIIu; // [1/mm]

        (double SigmaS, double EpsS, double X, Schnittgroessen Sg) Zustand(double chi)
        {
            var (epsOben, sg) = ZustandBeiChi(b, h, lagen, material, chi, bisektionsIterationen);
            double x = chi > 0.0 ? -epsOben / chi : 0.0; // Nulllinie [mm]: ε(z) = χ·(z − x)
            double epsS = chi * (dZug - x);
            return (SigmaStahl(epsS, material), epsS, x, sg);
        }

        double Hebelarm(double mKNm, double sigmaS) =>
            sigmaS * asZug > 0.0 ? mKNm * 1e6 / (sigmaS * asZug) : 0.0;

        var amBruch = Zustand(chiU);
        if (sigmaSZiel > amBruch.SigmaS)
        {
            // σ_s,ziel wird vor dem Bruchzustand nicht erreicht: Auf M_Rd begrenzen und Flag setzen.
            return new MomentBeiSigmaSResultat(bruch.MRd, chiU * 1000.0, amBruch.X, amBruch.SigmaS, amBruch.EpsS,
                Hebelarm(bruch.MRd, amBruch.SigmaS), bruch.MRd, false);
        }

        double low = 0.0, high = chiU;
        for (int i = 0; i < bisektionsIterationen; i++)
        {
            double mid = (low + high) / 2.0;
            if (Zustand(mid).SigmaS < sigmaSZiel) low = mid; else high = mid;
        }
        double chiLoesung = (low + high) / 2.0;
        var loesung = Zustand(chiLoesung);
        return new MomentBeiSigmaSResultat(loesung.Sg.Mint, chiLoesung * 1000.0, loesung.X, loesung.SigmaS, loesung.EpsS,
            Hebelarm(loesung.Sg.Mint, loesung.SigmaS), bruch.MRd, true);
    }

    /// <summary>Ergebnis des elastischen Zustand-II-GZG mit dreieckiger Beton-Druckzone.</summary>
    public record GzgZustandIiResultat(
        double M, double ChiProMeter, double X, double SigmaS, double EpsS, double Z,
        double MRd, bool ZielErreicht, double AlphaE, double Rho, double Ecm, double D, double As);

    /// <summary>
    /// Elastischer Zustand II: alpha_e = E_s/E_cm, rho = A_s/(b·d),
    /// x = d·(sqrt((alpha_e·rho)^2 + 2·alpha_e·rho) - alpha_e·rho), z = d - x/3.
    /// Das Moment wird aus T = sigma_s·A_s und z bestimmt; M und MRd sind hier das GZG-Widerstandsmoment.
    /// </summary>
    public static GzgZustandIiResultat GzgZustandIi(double b, double h, IReadOnlyList<Bewehrungslage> lagen, BetonMaterialien material, double sigmaSZiel)
    {
        if (sigmaSZiel <= 0.0) throw new ArgumentOutOfRangeException(nameof(sigmaSZiel), "Ziel-Stahlspannung muss positiv sein.");
        double dZug = lagen.Where(l => !l.Oben).Select(l => l.D(h)).DefaultIfEmpty(double.NaN).Max();
        double asZug = double.IsNaN(dZug) ? 0.0 : lagen.Where(l => !l.Oben && Math.Abs(l.D(h) - dZug) < 1e-9).Sum(l => l.As);
        if (double.IsNaN(dZug) || b <= 0.0 || dZug <= 0.0 || asZug <= 0.0)
            throw new InvalidOperationException("Zustand II benötigt positive Breiten-, Nutzlängen- und Bewehrungswerte.");

        double alphaE = material.Es / material.Ecm;
        double rho = asZug / (b * dZug);
        double alphaRho = alphaE * rho;
        double x = dZug * (Math.Sqrt(alphaRho * alphaRho + 2.0 * alphaRho) - alphaRho);
        double z = dZug - x / 3.0;
        double epsS = sigmaSZiel / material.Es;
        double chi = epsS / (dZug - x);
        double moment = sigmaSZiel * asZug * z / 1e6;
        return new GzgZustandIiResultat(moment, chi * 1000.0, x, sigmaSZiel, epsS, z,
            moment, true, alphaE, rho, material.Ecm, dZug, asZug);
    }
}
