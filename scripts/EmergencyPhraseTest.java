import com.safevoice.EmergencyPhrase;

public class EmergencyPhraseTest {
    public static void main(String[] args) {
        String[] matches = {"SafeVoice emergency", "safe voice emergency!", " SAFEVOICE   EMERGENCY "};
        String[] rejects = {null, "", "emergency", "do not say safevoice emergency", "safevoice emergency meeting", "help"};
        for (String value : matches) if (!EmergencyPhrase.matches(value)) throw new AssertionError(value);
        for (String value : rejects) if (EmergencyPhrase.matches(value)) throw new AssertionError(value);
        System.out.println("EmergencyPhrase: 9 cases passed");
    }
}
