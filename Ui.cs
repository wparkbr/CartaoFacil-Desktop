using System.Globalization;

internal static class Ui {
    internal static bool Portuguese = CultureInfo.CurrentUICulture.TwoLetterISOLanguageName == "pt";
    internal static string T(string ko, string pt) { return Portuguese ? pt : ko; }
}
