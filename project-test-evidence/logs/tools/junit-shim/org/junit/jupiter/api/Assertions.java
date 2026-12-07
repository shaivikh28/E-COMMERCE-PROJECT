package org.junit.jupiter.api;
import org.junit.jupiter.api.function.Executable;
public class Assertions {
  public static void assertEquals(Object e,Object a){ if(!java.util.Objects.equals(e,a)) throw new AssertionError("expected <"+e+"> but was <"+a+">"); }
  public static void assertEquals(Object e,Object a,String m){ if(!java.util.Objects.equals(e,a)) throw new AssertionError(m+" expected <"+e+"> but was <"+a+">"); }
  public static void assertTrue(boolean c){ if(!c) throw new AssertionError("expected true"); }
  public static void assertTrue(boolean c,String m){ if(!c) throw new AssertionError(m); }
  public static void assertFalse(boolean c){ if(c) throw new AssertionError("expected false"); }
  public static <T extends Throwable> T assertThrows(Class<T> t, Executable ex){ try{ ex.execute(); }catch(Throwable x){ if(t.isInstance(x)) return t.cast(x); throw new AssertionError("wrong exception "+x); } throw new AssertionError("expected "+t.getSimpleName()+" but nothing was thrown"); }
  public static void assertDoesNotThrow(Executable ex){ try{ ex.execute(); }catch(Throwable x){ throw new AssertionError("unexpected "+x); } }
}
