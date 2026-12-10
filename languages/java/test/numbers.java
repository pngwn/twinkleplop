class Numbers {
    int i = 0, j = 42, k = 1_000_000, oct = 0777, under = 0_7;
    long big = 9_223_372_036_854_775_807L, small = 1l;
    int hex = 0xFF, hex2 = 0X1234_abcd, bin = 0b1010, bin2 = 0B1111_0000;
    long hexLong = 0xFFFF_FFFFL, binLong = 0b1L;
    double d = 1.5, e = 1e3, f = 1.5e-3, g = 2E+10, h = .5, w = 1., z = 0.0;
    float fl = 1e3f, fl2 = 3.14F, fl3 = 2f, fl4 = .5f, fl5 = 1.f;
    double dd = 1d, dd2 = 2.5D, dd3 = 1e10d;
    double hexFloat = 0x1.8p3, hexFloat2 = 0x.8p1, hexFloat3 = 0x1p-2f, hexFloat4 = 0X1P+10d;
    int range = i < 10 ? -1 : +1;
    int[] arr = {1, 2, 3}, sized = new int[10];
    Object x = arr[0] * 2 % 3;
}
