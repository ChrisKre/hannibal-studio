use std::time::Instant;
fn main() {
    let a: Vec<String> = std::env::args().collect();
    let f = |i: usize| a[i].parse::<f64>().unwrap();
    let s = land::Stage { relief: std::fs::read(&a[1]).unwrap(), w: f(2) as i32, h: f(3) as i32, west: f(4), north: f(5), cell: f(6), top: f(7) };
    let mut out = vec![0u8; 512 * 512 * 8];
    for mpp in [4.0, 16.0] {
        let mut t = vec![];
        for i in 0..8 { let q = Instant::now(); land::tile(&s, i as f64 - 4.0, 0.0, mpp, &mut out); t.push(q.elapsed().as_secs_f64() * 1e3); }
        t.sort_by(|a, b| a.partial_cmp(b).unwrap());
        println!("{{\"mpp\":{},\"native_ms\":{:.1},\"sum\":{}}}", mpp, t[4], out.iter().map(|&v| v as u64).sum::<u64>());
    }
}
