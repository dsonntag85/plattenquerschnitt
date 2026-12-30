using Sia262.Engine;

// Konsolen-basierter Test-Runner (ohne externe Test-Frameworks).
// Aufruf: dotnet run --project tests/Sia262.Engine.Tests
// Exitcode 0 = alle Tests bestanden, 1 = mindestens ein Test fehlgeschlagen.

var tests = new List<(string Name, Action Run)>();
void Test(string name, Action run) => tests.Add((name, run));

void Near(double expected, double actual, double tol = 0.01)
{
    if (Math.Abs(expected - actual) > tol)
        throw new Exception($"Erwartet {expected}, erhalten {actual} (Toleranz {tol})");
}

// --- Mindestbewehrung: Beispiel P1 (h = 200, C25/30, B500B, Φ = 10, s = 150, w_nom = 0.5) ---
double asVorh = Mindestbewehrung.AsVorh(10, 150);
Test("AsVorh P1 = 5.24 cm²/m", () => Near(5.24, asVorh));
double ktRiss = Mindestbewehrung.KtRiss(200);
Test("Kt,Riss P1 = 0.909", () => Near(0.909, ktRiss, 0.001));
double ktFliess = Mindestbewehrung.KtFliess(200);
Test("Kt,Fliess P1 = 0.909", () => Near(0.909, ktFliess, 0.001));
double fctEffRiss = Mindestbewehrung.FctEff(2.6, ktRiss);
Test("Fct,eff,Riss P1 = 2.36 MPa", () => Near(2.36, fctEffRiss, 0.01));
double fctEffFliess = Mindestbewehrung.FctEff(2.6, ktFliess);
Test("Fct,eff,Fliess P1 = 2.36 MPa", () => Near(2.36, fctEffFliess, 0.01));
double sigma = Mindestbewehrung.SigmaSAdm(500, 205000, 2.6, 0.5, 10);
Test("SigmaSAdm P1 = 489.7 MPa", () => Near(489.7, sigma, 0.1));
double heff = Mindestbewehrung.HeffZentrisch(200);
Test("Heff P1 = 200 mm", () => Near(200, heff));
double asRiss = Mindestbewehrung.AsRiss(fctEffRiss, sigma, heff);
Test("AsRiss P1 = 4.83 cm²/m", () => Near(4.83, asRiss, 0.01));
double asFliess = Mindestbewehrung.AsFliess(fctEffFliess, 500, 200);
Test("AsFliess P1 = 4.73 cm²/m", () => Near(4.73, asFliess, 0.01));
double asErf = Mindestbewehrung.AsErf(asRiss, asFliess);
Test("AsErf P1 = 4.83 cm²/m", () => Near(4.83, asErf, 0.01));
Test("Ausnutzung P1 = 92 %", () => Near(0.92, Mindestbewehrung.Ausnutzung(asErf, asVorh), 0.01));

// --- Mindestbewehrung: Beispiel P2 (h = 300, C30/37, Φ = 12, s = 150) ---
double ktRiss2 = Mindestbewehrung.KtRiss(300);
double ktFliess2 = Mindestbewehrung.KtFliess(300);
double fctEffRiss2 = Mindestbewehrung.FctEff(2.9, ktRiss2);
Test("Fct,eff,Riss P2 = 2.52 MPa", () => Near(2.52, fctEffRiss2, 0.01));
double fctEffFliess2 = Mindestbewehrung.FctEff(2.9, ktFliess2);
Test("Fct,eff,Fliess P2 = 2.52 MPa", () => Near(2.52, fctEffFliess2, 0.01));
double sigma2 = Mindestbewehrung.SigmaSAdm(500, 205000, 2.9, 0.5, 12);
Test("SigmaSAdm P2 = 472.2 MPa", () => Near(472.2, sigma2, 0.1));
double asVorh2 = Mindestbewehrung.AsVorh(12, 150);
Test("AsVorh P2 = 7.54 cm²/m", () => Near(7.54, asVorh2));
double heff2 = Mindestbewehrung.HeffZentrisch(300);
double asRiss2 = Mindestbewehrung.AsRiss(fctEffRiss2, sigma2, heff2);
Test("AsRiss P2 = 8.01 cm²/m", () => Near(8.01, asRiss2, 0.01));
double asFliess2 = Mindestbewehrung.AsFliess(fctEffFliess2, 500, 300);
Test("AsFliess P2 = 7.57 cm²/m", () => Near(7.57, asFliess2, 0.01));

// --- Biegung GZT: P1 ---
double dx = Biegung.Dx(200, 30, 10);
Test("Dx P1 = 165 mm", () => Near(165, dx));
double zx = Biegung.Zx(dx, asVorh, 435, 16.5);
Test("Zx P1 = 158.1 mm", () => Near(158.1, zx, 0.1));
Test("MRd,x P1 = 36.0 kNm/m", () => Near(36.0, Biegung.MRd(asVorh, 435, zx), 0.1));
double dy = Biegung.Dy(200, 30, 10);
Test("Dy P1 = 155 mm", () => Near(155, dy));
double zy = Biegung.Zy(dy, asVorh, 435, 16.5);
Test("Zy P1 = 148.1 mm", () => Near(148.1, zy, 0.1));
Test("MRd,y P1 = 33.7 kNm/m", () => Near(33.7, Biegung.MRd(asVorh, 435, zy), 0.1));

// --- Biegung GZT: P2 ---
double dx2 = Biegung.Dx(300, 30, 12);
double zx2 = Biegung.Zx(dx2, asVorh2, 435, 20.0);
Test("Zx P2 = 255.8 mm", () => Near(255.8, zx2, 0.1));
Test("MRd,x P2 = 83.9 kNm/m", () => Near(83.9, Biegung.MRd(asVorh2, 435, zx2), 0.1));
double dy2 = Biegung.Dy(300, 30, 12);
double zy2 = Biegung.Zy(dy2, asVorh2, 435, 20.0);
Test("Zy P2 = 243.8 mm", () => Near(243.8, zy2, 0.1));
Test("MRd,y P2 = 80.0 kNm/m", () => Near(80.0, Biegung.MRd(asVorh2, 435, zy2), 0.1));

// --- Querkraft: P1 (α = 45°, D_max = 32, C25/30) ---
double kg = Querkraft.Kg(32, 25);
Test("Kg P1 = 1.2", () => Near(1.2, kg));
double kd = Querkraft.Kd(435, 205000, 155, kg);
Test("Kd P1 = 0.717", () => Near(0.717, kd, 0.001));
Test("VRd,Platte P1 = 111.1 kN/m", () => Near(111.1, Querkraft.VRdPlatte(kd, 1.0, 155), 0.1));
double eps1 = Querkraft.Eps1(435, 205000, 45);
Test("Eps1 P1 = 0.004122", () => Near(0.004122, eps1, 0.000001));
double kc = Querkraft.Kc(eps1);
Test("Kc P1 = 0.701", () => Near(0.701, kc, 0.001));
double z = 0.9 * 155;
Test("VRd,c P1 = 806.7 kN/m", () => Near(806.7, Querkraft.VRdc(kc, 16.5, z, 45), 0.1));
double asw = Querkraft.Asw(10, 200);
Test("Asw P1 = 19.63 cm²/m²", () => Near(19.63, asw));
Test("VRd,s P1 = 119.1 kN/m", () => Near(119.1, Querkraft.VRds(asw, z, 435, 45), 0.1));

// --- Querkraft: P2 (h = 300, d_y = 252) ---
double kd2 = Querkraft.Kd(435, 205000, 252, kg);
Test("Kd P2 = 0.609", () => Near(0.609, kd2, 0.001));
Test("VRd,Platte P2 = 153.5 kN/m", () => Near(153.5, Querkraft.VRdPlatte(kd2, 1.0, 252), 0.1));
double z2 = 0.9 * 252;
Test("VRd,c P2 = 1311.5 kN/m", () => Near(1311.5, Querkraft.VRdc(kc, 16.5, z2, 45), 0.5));
Test("VRd,s P2 = 193.7 kN/m", () => Near(193.7, Querkraft.VRds(asw, z2, 435, 45), 0.1));

// --- Mengen: P1 ---
Test("BetonKubatur P1 = 10.00 m³", () => Near(10.0, Mengen.BetonKubatur(50, 200)));
Test("Tonnage 1.0-fach P1 = 823 kg", () => Near(823, Mengen.Tonnage(82.3, 10)));
Test("Tonnage 1.3-fach P1 = 1070 kg", () => Near(1070, Mengen.Tonnage(107.0, 10)));

// --- M-chi Schritt 1: Zustand I & Rissmoment ---
var matKurz = new BetonMaterialien(Fcd: 16.5, Fct: 2.6, Fsd: 435, Es: 205000, Phi: 0, EpsCs: 0);
Test("MChi E_cm = 10000·f_cm^(1/3)", () => Near(10000.0 * Math.Pow(32.75, 1.0 / 3.0), matKurz.Ecm, 0.001));

var r0 = MChi.ZustandI(1000, 200, Array.Empty<Bewehrungslage>(), matKurz);
Test("MChi Ai unbewehrt = b·h", () => Near(200000, r0.Ai, 0.001));
Test("MChi Zsi unbewehrt = h/2", () => Near(100, r0.Zsi, 0.000001));
Test("MChi Ii unbewehrt = b·h³/12", () => Near(1000.0 * Math.Pow(200, 3) / 12.0, r0.Ii, 1000));
Test("MChi Wiu unbewehrt = b·h²/6", () => Near(1000.0 * 200.0 * 200.0 / 6.0, r0.Wiu, 1000));
Test("MChi Mcr unbewehrt = 17.333 kNm", () => Near(17.3333, r0.Mcr, 0.001));
Test("MChi ChiIcr unbewehrt > 0", () => { if (!(r0.ChiIcr > 0)) throw new Exception("ChiIcr <= 0"); });

var lageUnten = new Bewehrungslage(7, 10, 30, false);
Test("Lage d unten = h - a", () => Near(170, lageUnten.D(200)));
Test("Lage As = n·π·d_s²/4", () => Near(7 * Math.PI * 100 / 4.0, lageUnten.As, 0.001));
var lageOben = new Bewehrungslage(2, 10, 30, true);
Test("Lage d oben = a", () => Near(30, lageOben.D(200)));

var r1 = MChi.ZustandI(1000, 200, new List<Bewehrungslage> { lageUnten }, matKurz);
Test("MChi Ai bewehrt > unbewehrt", () => { if (!(r1.Ai > r0.Ai)) throw new Exception("Ai nicht groesser"); });
Test("MChi Zsi bewehrt > h/2", () => { if (!(r1.Zsi > 100)) throw new Exception("Zsi nicht > h/2"); });
Test("MChi Mcr bewehrt > unbewehrt", () => { if (!(r1.Mcr > r0.Mcr)) throw new Exception("Mcr nicht groesser"); });
Test("MChi ChiIcr bewehrt > 0", () => { if (!(r1.ChiIcr > 0)) throw new Exception("ChiIcr <= 0"); });

var matLang = new BetonMaterialien(Fcd: 16.5, Fct: 2.6, Fsd: 435, Es: 205000, Phi: 2.0, EpsCs: -0.0002);
var rLang = MChi.ZustandI(1000, 200, Array.Empty<Bewehrungslage>(), matLang);
Test("MChi E_c,eff Langzeit = E_cm/(1+φ)", () => Near(matLang.Ecm / 3.0, rLang.Eceff, 0.001));

// --- M-chi Schritt 2: Materialgesetze & Schnittgroessenintegration ---
Test("SigmaBeton Zug = 0", () => Near(0, MChi.SigmaBeton(0.001, matKurz)));
Test("SigmaBeton Parabel ε=-0.001 = -12.375 MPa", () => Near(-12.375, MChi.SigmaBeton(-0.001, matKurz), 0.001));
Test("SigmaBeton Rechteck ε=-0.002 = -f_cd", () => Near(-16.5, MChi.SigmaBeton(-0.002, matKurz)));
Test("SigmaBeton Rechteck ε=-0.003 = -f_cd", () => Near(-16.5, MChi.SigmaBeton(-0.003, matKurz)));
Test("SigmaStahl elastisch ε=0.001 = 205 MPa", () => Near(205, MChi.SigmaStahl(0.001, matKurz), 0.001));
Test("SigmaStahl Fliess ε_sd = f_sd", () => Near(435, MChi.SigmaStahl(matKurz.EpsSd, matKurz), 0.001));
Test("SigmaStahl Plateau nach Fliess (keine Verfestigung)", () =>
{
    double eps = (matKurz.EpsSd + matKurz.EpsUd) / 2.0;
    Near(435, MChi.SigmaStahl(eps, matKurz), 0.001);
    Near(435, MChi.SigmaStahl(matKurz.EpsUd + 0.01, matKurz), 0.001);
});
Test("SigmaStahl Druck = -f_sd", () => Near(-435, MChi.SigmaStahl(-0.01, matKurz)));

var sgDruck = MChi.SchnittgroessenIntegration(1000, 200, Array.Empty<Bewehrungslage>(), matKurz, -0.001, -0.001);
Test("Integration Druck N_int = -2475 kN", () => Near(-2475, sgDruck.Nint, 1));
Test("Integration Druck M_int = 0", () => Near(0, sgDruck.Mint, 0.001));
var sgZug = MChi.SchnittgroessenIntegration(1000, 200, Array.Empty<Bewehrungslage>(), matKurz, 0.001, 0.001);
Test("Integration Zug N_int = 0", () => Near(0, sgZug.Nint, 0.0001));
Test("Integration Zug M_int = 0", () => Near(0, sgZug.Mint, 0.0001));
var sgBiegung = MChi.SchnittgroessenIntegration(1000, 200, Array.Empty<Bewehrungslage>(), matKurz, -0.002, 0.002);
Test("Integration Biegung χ = 2e-5 1/mm", () => Near(0.00002, sgBiegung.Chi, 0.0000001));
Test("Integration Biegung x = 100 mm", () => Near(100, sgBiegung.X, 0.001));
Test("Integration Biegung N_int < 0", () => { if (!(sgBiegung.Nint < 0)) throw new Exception("N_int nicht negativ"); });
Test("Integration Biegung M_int > 0", () => { if (!(sgBiegung.Mint > 0)) throw new Exception("M_int nicht positiv"); });

// --- M-chi Schritt 3: Bruchzustand (ULS) ---
var bruch = MChi.Bruchzustand(1000, 200, new List<Bewehrungslage> { lageUnten }, matKurz);
Test("MChi Bruch N_int = 0", () => Near(0, bruch.Nint, 0.1));
Test("MChi Bruch M_Rd > 0", () => { if (!(bruch.MRd > 0)) throw new Exception("M_Rd <= 0"); });
Test("MChi Bruch M_Rd > M_cr", () => { if (!(bruch.MRd > r1.Mcr)) throw new Exception("M_Rd <= M_cr"); });
Test("MChi Bruch x_u in [0,h]", () => { if (!(bruch.Xu >= 0 && bruch.Xu <= 200)) throw new Exception("x_u ausserhalb [0,h]"); });
Test("MChi Bruch Chi_II,u > 0", () => { if (!(bruch.ChiIIu > 0)) throw new Exception("Chi_II,u <= 0"); });
Test("MChi Bruch t in (0,1)", () => { if (!(bruch.T > 0 && bruch.T < 1)) throw new Exception("t ausserhalb (0,1)"); });

// --- M-chi Schritt 4: M-chi-Kurve & Fliesspunkt ---
var kurve = MChi.Kurve(1000, 200, new List<Bewehrungslage> { lageUnten }, matKurz);
Test("MChi Kurve 51 Punkte", () => Near(51, kurve.Punkte.Count));
Test("MChi KurveStart M = 0", () => Near(0, kurve.Punkte[0].M, 0.001));
Test("MChi KurveEnde M = M_Rd", () => Near(bruch.MRd, kurve.Punkte[^1].M, 0.1));
Test("MChi KurveEnde Chi = chi_II,u", () => Near(bruch.ChiIIu * 1000.0, kurve.Punkte[^1].ChiProMeter, 0.001));
Test("MChi Fliesspunkt vorhanden", () => { if (kurve.Fliesspunkt is null) throw new Exception("Fliesspunkt fehlt"); });
Test("MChi Fliesspunkt M <= M_Rd", () => { if (!(kurve.Fliesspunkt!.M <= bruch.MRd + 0.001)) throw new Exception("M_y > M_Rd"); });
Test("MChi Kurve monoton nicht fallend", () =>
{
    for (int i = 1; i < kurve.Punkte.Count; i++)
        if (kurve.Punkte[i].M < kurve.Punkte[i - 1].M - 0.05) throw new Exception($"M faellt bei Punkt {i}");
});
var kurveUnbewehrt = MChi.Kurve(1000, 200, Array.Empty<Bewehrungslage>(), matKurz);
Test("MChi Kurve unbewehrt M = 0", () => { foreach (var p in kurveUnbewehrt.Punkte) Near(0, p.M, 0.001); });
Test("MChi Kurve unbewehrt kein Fliesspunkt", () => { if (kurveUnbewehrt.Fliesspunkt is not null) throw new Exception("Fliesspunkt unexpected"); });

// --- M-chi Schritt 5: Tension Stiffening ---
var ergebnis = MChi.MitTensionStiffening(kurve, r1, matKurz, new List<Bewehrungslage> { lageUnten }, 200);
Test("MChi TS Punktezahl = Kurve", () => Near(kurve.Punkte.Count, ergebnis.Punkte.Count));
Test("MChi TS Start = (0,0)", () => { Near(0, ergebnis.Punkte[0].ChiProMeter, 0.000001); Near(0, ergebnis.Punkte[0].M, 0.001); });
Test("MChi TS Mcr/ChiCr = Zustand I", () => { Near(r1.Mcr, ergebnis.Mcr); Near(r1.ChiIcr, ergebnis.ChiCr, 0.000001); });
Test("MChi TS State I fuer M <= M_cr", () =>
{
    for (int i = 0; i < kurve.Punkte.Count; i++)
    {
        var p = kurve.Punkte[i];
        if (p.M > r1.Mcr) continue;
        double chiI = (p.M * 1e6) / (matKurz.Eceff * r1.Ii) * 1000.0;
        Near(chiI, ergebnis.Punkte[i].ChiProMeter, 0.0001);
    }
});
Test("MChi TS letzter Punkt chi_m Formel", () =>
{
    var last = kurve.Punkte[^1];
    double chiI = (last.M * 1e6) / (matKurz.Eceff * r1.Ii) * 1000.0;
    double zeta = 1.0 - Math.Pow(r1.Mcr / last.M, 2.0);
    Near((1 - zeta) * chiI + zeta * last.ChiProMeter, ergebnis.Punkte[^1].ChiProMeter, 0.0001);
});
Test("MChi TS chi_m zwischen chi_I und chi_II", () =>
{
    for (int i = 0; i < kurve.Punkte.Count; i++)
    {
        var p = kurve.Punkte[i];
        if (p.M <= r1.Mcr) continue;
        double chiI = (p.M * 1e6) / (matKurz.Eceff * r1.Ii) * 1000.0;
        double mapped = ergebnis.Punkte[i].ChiProMeter;
        double min = Math.Min(chiI, p.ChiProMeter) - 0.0001;
        double max = Math.Max(chiI, p.ChiProMeter) + 0.0001;
        if (mapped < min || mapped > max) throw new Exception($"chi_m ausserhalb Interpolation bei Punkt {i}");
    }
});
Test("MChi TS Fliesspunkt gemappt", () =>
{
    if (kurve.Fliesspunkt is null || ergebnis.Fliesspunkt is null) throw new Exception("Fliesspunkt fehlt");
    Near(kurve.Fliesspunkt.M, ergebnis.Fliesspunkt.M);
    if (!(ergebnis.ChiY > 0 && ergebnis.ChiY <= ergebnis.ChiU + 0.0001)) throw new Exception("chi_y ausserhalb");
});
Test("MChi TS Mukappa = chi_u/chi_y", () => Near(ergebnis.ChiU / ergebnis.ChiY, ergebnis.Mukappa, 0.0001));
Test("MChi TS XuProDmax = x_u/d_max", () => Near(bruch.Xu / 170.0, ergebnis.XuProDmax, 0.000001));

var kurveLang = MChi.Kurve(1000, 200, new List<Bewehrungslage> { lageUnten }, matLang);
var rLangBewehrt = MChi.ZustandI(1000, 200, new List<Bewehrungslage> { lageUnten }, matLang);
var ergebnisLang = MChi.MitTensionStiffening(kurveLang, rLangBewehrt, matLang, new List<Bewehrungslage> { lageUnten }, 200, beta: 0.5, chiCsI: 0.001);
Test("MChi TS Langzeit letzter Punkt", () =>
{
    var last = kurveLang.Punkte[^1];
    double chiI = (last.M * 1e6) / (matLang.Eceff * rLangBewehrt.Ii) * 1000.0 + 0.001;
    double zeta = 1.0 - 0.5 * Math.Pow(rLangBewehrt.Mcr / last.M, 2.0);
    Near((1 - zeta) * chiI + zeta * last.ChiProMeter, ergebnisLang.Punkte[^1].ChiProMeter, 0.0001);
});

// --- M-chi / GZG: Moment bei Erreichen von sigma_s,ziel ueber chi und Nulllinie x ---
// P1 als Einzelstab-Streifen: b = s = 150 mm, 1 Lage Phi10, d_x = h - c_v - 0.5·Phi = 165 mm.
var lagenX = new List<Bewehrungslage> { new Bewehrungslage(1, 10, 35, false) };
Test("MChi GZG Lage d_x = 165 mm", () => Near(165, lagenX[0].D(200)));
var zX = MChi.ZustandI(150, 200, lagenX, matKurz);
var bruchX = MChi.Bruchzustand(150, 200, lagenX, matKurz);
var gzg435 = MChi.MomentBeiStahlspannung(150, 200, lagenX, matKurz, 435);
Test("MChi GZG sigma=435 erreicht", () => { if (!gzg435.ZielErreicht) throw new Exception("Ziel nicht erreicht"); });
Test("MChi GZG SigmaS = 435 MPa", () => Near(435, gzg435.SigmaS, 0.5));
Test("MChi GZG eps_s = chi·(d-x)", () => Near(gzg435.ChiProMeter / 1000.0 * (165.0 - gzg435.X), gzg435.EpsS, 0.0000001));
Test("MChi GZG eps_s = eps_sd bei Fliessen", () => Near(matKurz.EpsSd, gzg435.EpsS, 0.000003));
Test("MChi GZG M_y > M_cr", () => { if (!(gzg435.M > zX.Mcr)) throw new Exception("M_y <= M_cr"); });
Test("MChi GZG M_y < M_Rd", () => { if (!(gzg435.M < bruchX.MRd)) throw new Exception("M_y >= M_Rd"); });
Test("MChi GZG Hebelarm z in (0,h]", () => { if (!(gzg435.Z > 0 && gzg435.Z <= 200)) throw new Exception("z ausserhalb (0,h]"); });
Test("MChi GZG z = M/T", () => Near(gzg435.M * 1e6 / (435 * lagenX[0].As), gzg435.Z, 0.5));
var gzg205 = MChi.MomentBeiStahlspannung(150, 200, lagenX, matKurz, 205);
Test("MChi GZG sigma=205 erreicht und M kleiner", () =>
{
    if (!gzg205.ZielErreicht) throw new Exception("Ziel nicht erreicht");
    Near(205, gzg205.SigmaS, 0.5);
    if (!(gzg205.M < gzg435.M)) throw new Exception("M(205) nicht kleiner als M(435)");
});
var gzgCap = MChi.MomentBeiStahlspannung(150, 200, lagenX, matKurz, matKurz.Fsd + 20);
Test("MChi GZG Ziel ueber f_sd nicht erreichbar", () => { if (gzgCap.ZielErreicht) throw new Exception("Ziel faelschlich erreicht"); });
Test("MChi GZG Begrenzung auf M_Rd", () => Near(bruchX.MRd, gzgCap.M, 0.001));
Test("MChi GZG SigmaS am Bruch = SigmaStahl(chi·(d-x))", () =>
    Near(MChi.SigmaStahl(bruchX.ChiIIu * (165.0 - bruchX.Xu), matKurz), gzgCap.SigmaS, 0.5));
var lagenY = new List<Bewehrungslage> { new Bewehrungslage(1, 10, 45, false) };
var gzgY = MChi.MomentBeiStahlspannung(150, 200, lagenY, matKurz, 435);
Test("MChi GZG 2. Lage d_y = 155 mm", () => Near(155, lagenY[0].D(200)));
Test("MChi GZG M_y,d_y < M_y,d_x", () => { if (!(gzgY.M < gzg435.M)) throw new Exception("M_y(d_y) nicht kleiner"); });

Test("MChi GZG m_Rd bei sigma=435 = 34.23 kNm/m", () => Near(34.23, gzg435.M * 1000 / 150, 0.05));
Test("MChi Bruch M_Rd = 35.91 kNm/m (ohne Verfestigung)", () => Near(35.91, bruchX.MRd * 1000 / 150, 0.05));
Test("MChi GZT Designwerte kohärent mit Biegung GZT", () =>
{
    double asVorhDesign = Mindestbewehrung.AsVorh(10, 150);
    double gztDesign = Biegung.MRd(asVorhDesign, 435, Biegung.Zx(165, asVorhDesign, 435, 16.5));
    Near(gztDesign, bruchX.MRd * 1000.0 / 150.0, 0.2);
});
Test("MChi GZG sigma_s,adm P1=489.7 nicht erreichbar", () =>
{
    var g = MChi.MomentBeiStahlspannung(150, 200, lagenX, matKurz, 489.7);
    if (g.ZielErreicht) throw new Exception("489.7 MPa ueber sigma_max; Flag fehlt");
    Near(bruchX.MRd, g.M, 0.001);
    Near(435, g.SigmaS, 0.1); // Plateau bei f_sd: keine Verfestigung
});

var gzgP1 = MChi.MomentBeiStahlspannung(150, 200, lagenX, matKurz, 489.7, fSk: 500);
Test("MChi GZG f_sk: sigma_s,adm P1=489.7 erreicht", () => { if (!gzgP1.ZielErreicht) throw new Exception("Ziel nicht erreicht"); });
Test("MChi GZG f_sk: SigmaS = 489.7 MPa", () => Near(489.7, gzgP1.SigmaS, 0.5));
Test("MChi GZG f_sk: eps_s elastisch = sigma/E_s", () => Near(489.7 / 205000.0, gzgP1.EpsS, 0.000003));
Test("MChi GZG f_sk: eps_s = chi·(d-x)", () => Near(gzgP1.ChiProMeter / 1000.0 * (165.0 - gzgP1.X), gzgP1.EpsS, 0.0000001));
Test("MChi GZG f_sk: M(489.7) > M(435)", () => { if (!(gzgP1.M > gzg435.M)) throw new Exception("M nicht groesser"); });
Test("MChi GZG f_sk: M <= M_Rd", () => { if (!(gzgP1.M <= gzgP1.MRd + 0.001)) throw new Exception("M > M_Rd"); });
Test("MChi GZG f_sk: sigma=f_sk beim Fliessen", () =>
{
    var g = MChi.MomentBeiStahlspannung(150, 200, lagenX, matKurz, 500, fSk: 500);
    Near(500, g.SigmaS, 0.5);
    Near(500 / 205000.0, g.EpsS, 0.000003);
});
Test("MChi GZG f_sk: m_Rd,GZG P1 = 38.48 kNm/m", () => Near(38.48, gzgP1.M * 1000 / 150, 0.05));

// --- Biegung GZG: m_Rd,GZG,x/y aus M-χ für P1/P2 ---
var mrdGzgX = Biegung.MrdGzg(200, 30, 10, 150, 16.5, 2.6, 500, 0.5, false);
Test("MrdGzg P1 x: sigma_s,adm = 489.7", () => Near(489.7, mrdGzgX.SigmaS, 0.5));
Test("MrdGzg P1 x: Ziel erreicht", () => { if (!mrdGzgX.ZielErreicht) throw new Exception("Ziel nicht erreicht"); });
Test("MrdGzg P1 x = 38.48 kNm/m", () => Near(38.48, mrdGzgX.M, 0.05));
var mrdGzgY = Biegung.MrdGzg(200, 30, 10, 150, 16.5, 2.6, 500, 0.5, true);
Test("MrdGzg P1 y: Ziel erreicht", () => { if (!mrdGzgY.ZielErreicht) throw new Exception("Ziel nicht erreicht"); });
Test("MrdGzg P1 y < x", () => { if (!(mrdGzgY.M < mrdGzgX.M)) throw new Exception("y nicht kleiner x"); });
var mrdGzgX2 = Biegung.MrdGzg(300, 30, 12, 150, 20.0, 2.9, 500, 0.5, false);
var mrdGzgY2 = Biegung.MrdGzg(300, 30, 12, 150, 20.0, 2.9, 500, 0.5, true);
Test("MrdGzg P2 x: Ziel erreicht", () => { if (!mrdGzgX2.ZielErreicht) throw new Exception("Ziel nicht erreicht"); });
Test("MrdGzg P2 y < x", () => { if (!(mrdGzgY2.M < mrdGzgX2.M)) throw new Exception("y nicht kleiner x"); });
Test("MrdGzg P1 y = 36.04 kNm/m", () => Near(36.04, mrdGzgY.M, 0.05));
Test("MrdGzg P2 x = 86.68 kNm/m", () => Near(86.68, mrdGzgX2.M, 0.05));
Test("MrdGzg P2 y = 82.58 kNm/m", () => Near(82.58, mrdGzgY2.M, 0.05));
Test("MrdGzg P2 x: sigma_s,adm = 472.2", () => Near(472.2, mrdGzgX2.SigmaS, 0.1));

// --- Biegung GZG: elastischer Zustand II mit dreieckiger Druckzone ---
var mrdIiX = Biegung.MrdGzgZustandIi(200, 30, 10, 150, 16.5, 2.6, 500, 0.5, false);
Test("MrdGzgZustandIi P1 x: sigma_s,adm = 489.7", () => Near(489.7, mrdIiX.SigmaS, 0.1));
Test("MrdGzgZustandIi P1 x: alpha_e = 6.407", () => Near(6.407, mrdIiX.AlphaE, 0.001));
Test("MrdGzgZustandIi P1 x: x = 30.09 mm", () => Near(30.087, mrdIiX.X, 0.01));
Test("MrdGzgZustandIi P1 x: z = 154.97 mm", () => Near(154.971, mrdIiX.Z, 0.01));
Test("MrdGzgZustandIi P1 x = 39.74 kNm/m", () => Near(39.739, mrdIiX.M, 0.05));
var mrdIiY = Biegung.MrdGzgZustandIi(200, 30, 10, 150, 16.5, 2.6, 500, 0.5, true);
Test("MrdGzgZustandIi P1 y = 37.26 kNm/m", () => Near(37.262, mrdIiY.M, 0.05));
var mrdIiX2 = Biegung.MrdGzgZustandIi(300, 30, 12, 150, 20.0, 2.9, 500, 0.5, false);
Test("MrdGzgZustandIi P2 x = 88.66 kNm/m", () => Near(88.658, mrdIiX2.M, 0.05));
var mrdIiY2 = Biegung.MrdGzgZustandIi(300, 30, 12, 150, 20.0, 2.9, 500, 0.5, true);
Test("MrdGzgZustandIi P2 y = 84.52 kNm/m", () => Near(84.520, mrdIiY2.M, 0.05));

// --- M-chi SVG-Visualisierung ---
var svg = MChiSvg.KurveAlsSvg(ergebnis, kurve);
Test("MChi SVG ist svg", () => { if (!svg.Contains("<svg") || !svg.Contains("</svg>")) throw new Exception("kein svg"); });
Test("MChi SVG viewBox", () => { if (!svg.Contains("viewBox=\"0 0 640 420\"")) throw new Exception("viewBox fehlt"); });
Test("MChi SVG Achsentitel", () => { if (!svg.Contains("χ [1/m]") || !svg.Contains("M [kNm]")) throw new Exception("Achsentitel fehlt"); });
Test("MChi SVG Kennpunkt-Label", () => { foreach (var l in new[] { ">cr</tspan>", ">y</tspan>", ">Rd</tspan>" }) if (!svg.Contains(l)) throw new Exception(l + " fehlt"); });
Test("MChi SVG 3 Marker", () => Near(3, svg.Split("<circle").Length - 1));
Test("MChi SVG 2 Polylines", () => Near(2, svg.Split("<polyline").Length - 1));
Test("MChi SVG nackte Kurve gestrichelt", () => { if (!svg.Contains("stroke-dasharray")) throw new Exception("dasharray fehlt"); });
var svgOhneNackt = MChiSvg.KurveAlsSvg(ergebnis);
Test("MChi SVG ohne nackte Kurve: 1 Polyline, kein dasharray", () =>
{
    Near(1, svgOhneNackt.Split("<polyline").Length - 1);
    if (svgOhneNackt.Contains("stroke-dasharray")) throw new Exception("dasharray unexpected");
});
Test("MChi SVG mFaktor/mAchse", () =>
{
    var s2 = MChiSvg.KurveAlsSvg(ergebnis, null, mFaktor: 1000.0 / 150.0, mAchse: "M [kNm/m]");
    if (!s2.Contains("M [kNm/m]")) throw new Exception("mAchse fehlt");
    if (s2 == svgOhneNackt) throw new Exception("mFaktor ohne Wirkung");
});
var ergebnisUnbewehrt = MChi.MitTensionStiffening(kurveUnbewehrt, r0, matKurz, Array.Empty<Bewehrungslage>(), 200);
var svgUnbewehrt = MChiSvg.KurveAlsSvg(ergebnisUnbewehrt);
Test("MChi SVG unbewehrt: 2 Marker, kein M_y", () =>
{
    Near(2, svgUnbewehrt.Split("<circle").Length - 1);
    if (svgUnbewehrt.Contains(">y</tspan>")) throw new Exception("M_y unexpected");
});

// --- Test-Runner ---
int failed = 0;
foreach (var (name, run) in tests)
{
    try
    {
        run();
        Console.WriteLine($"PASS {name}");
    }
    catch (Exception ex)
    {
        failed++;
        Console.WriteLine($"FAIL {name}: {ex.Message}");
    }
}
Console.WriteLine($"{tests.Count - failed}/{tests.Count} Tests bestanden");
return failed == 0 ? 0 : 1;
