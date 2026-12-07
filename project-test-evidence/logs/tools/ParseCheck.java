import javax.tools.*;
import com.sun.source.util.JavacTask;
import java.io.File;
import java.nio.file.*;
import java.util.*;
import java.util.stream.*;

public class ParseCheck {
    public static void main(String[] a) throws Exception {
        JavaCompiler c = ToolProvider.getSystemJavaCompiler();
        List<File> files;
        try (Stream<Path> s = Files.walk(Paths.get(a[0]))) {
            files = s.filter(p -> p.toString().endsWith(".java")).map(Path::toFile).sorted().collect(Collectors.toList());
        }
        DiagnosticCollector<JavaFileObject> d = new DiagnosticCollector<>();
        try (StandardJavaFileManager fm = c.getStandardFileManager(d, null, null)) {
            JavacTask t = (JavacTask) c.getTask(null, fm, d, List.of("-proc:none"), null, fm.getJavaFileObjectsFromFiles(files));
            t.parse();
        }
        long errors = d.getDiagnostics().stream().filter(x -> x.getKind() == Diagnostic.Kind.ERROR).count();
        d.getDiagnostics().forEach(x -> System.out.println(x));
        System.out.println("Parsed " + files.size() + " Java files, syntax errors: " + errors);
        System.exit(errors == 0 ? 0 : 1);
    }
}
