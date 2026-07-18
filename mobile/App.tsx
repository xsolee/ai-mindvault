import { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { ingest, query } from "./src/api";

type QA = { question: string; answer: string };

export default function App() {
  const [docText, setDocText] = useState("");
  const [docSource, setDocSource] = useState("");
  const [ingestStatus, setIngestStatus] = useState<string | null>(null);
  const [ingesting, setIngesting] = useState(false);

  const [question, setQuestion] = useState("");
  const [history, setHistory] = useState<QA[]>([]);
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleIngest = async () => {
    if (!docText.trim()) return;
    setIngesting(true);
    setIngestStatus(null);
    try {
      const res = await ingest(docText.trim(), docSource.trim() || "manual");
      setIngestStatus(`Ingested ${res.chunks_ingested} chunk(s).`);
      setDocText("");
      setDocSource("");
    } catch (e) {
      setIngestStatus(e instanceof Error ? e.message : "Ingest failed.");
    } finally {
      setIngesting(false);
    }
  };

  const handleAsk = async () => {
    const q = question.trim();
    if (!q) return;
    setAsking(true);
    setError(null);
    try {
      const res = await query(q);
      setHistory((prev) => [...prev, { question: q, answer: res.answer }]);
      setQuestion("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Query failed.");
    } finally {
      setAsking(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <StatusBar style="auto" />
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.title}>MindVault</Text>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Ingest</Text>
          <TextInput
            style={styles.input}
            placeholder="Source label (optional)"
            value={docSource}
            onChangeText={setDocSource}
          />
          <TextInput
            style={[styles.input, styles.textArea]}
            placeholder="Paste text to remember..."
            value={docText}
            onChangeText={setDocText}
            multiline
          />
          <Pressable
            style={[styles.button, ingesting && styles.buttonDisabled]}
            onPress={handleIngest}
            disabled={ingesting}
          >
            {ingesting ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.buttonText}>Ingest</Text>
            )}
          </Pressable>
          {ingestStatus && <Text style={styles.status}>{ingestStatus}</Text>}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Ask</Text>
          {history.map((qa, i) => (
            <View key={i} style={styles.qa}>
              <Text style={styles.question}>Q: {qa.question}</Text>
              <Text style={styles.answer}>A: {qa.answer}</Text>
            </View>
          ))}
          {error && <Text style={styles.error}>{error}</Text>}
          <TextInput
            style={styles.input}
            placeholder="Ask a question..."
            value={question}
            onChangeText={setQuestion}
            onSubmitEditing={handleAsk}
          />
          <Pressable
            style={[styles.button, asking && styles.buttonDisabled]}
            onPress={handleAsk}
            disabled={asking}
          >
            {asking ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.buttonText}>Ask</Text>
            )}
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#fff" },
  scroll: { padding: 20, paddingTop: 60, gap: 24 },
  title: { fontSize: 28, fontWeight: "700" },
  section: { gap: 10 },
  sectionTitle: { fontSize: 18, fontWeight: "600" },
  input: {
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 8,
    padding: 10,
    fontSize: 15,
  },
  textArea: { minHeight: 100, textAlignVertical: "top" },
  button: {
    backgroundColor: "#2563eb",
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: "center",
  },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { color: "#fff", fontWeight: "600" },
  status: { color: "#555" },
  error: { color: "#dc2626" },
  qa: {
    gap: 2,
    borderLeftWidth: 3,
    borderLeftColor: "#2563eb",
    paddingLeft: 10,
  },
  question: { fontWeight: "600" },
  answer: { color: "#333" },
});
