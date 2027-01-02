#pragma once
#include <algorithm>
#include <atomic>
#include <cmath>
#include <cstdio>
#include <random>
#include <thread>
#include <vector>
using namespace std;
struct V {
  float x, y, z;
  V operator-(V b) const { return {x - b.x, y - b.y, z - b.z}; }
  V operator+(V b) const { return {x + b.x, y + b.y, z + b.z}; }
  V operator*(float b) const { return {x * b, y * b, z * b}; }
  float at(int i) const { return i == 0 ? x : i == 1 ? y : z; }
};
V cross(V a, V b) {
  return {a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x};
}
float dot(V a, V b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
struct Point {
  V p;
};
struct Tri {
  Point a, b, c;
  V mid;
};
vector<Tri> tris;

struct Box {
  V lo = {1e6, 1e6, 1e6}, hi = {-1e6, -1e6, -1e6};
  int start, end, left = -1, right = -1;
  void expand(V p) {
    lo = {min(p.x, lo.x), min(p.y, lo.y), min(p.z, lo.z)};
    hi = {max(p.x, hi.x), max(p.y, hi.y), max(p.z, hi.z)};
  }
};
vector<Box> tree;
int build(int start, int end) {
  Box b;
  b.start = start;
  b.end = end;
  for (int i = start; i < end; ++i) {
    auto &t = tris[i];
    b.expand(t.a.p);
    b.expand(t.b.p);
    b.expand(t.c.p);
  }
  int id = tree.size();
  tree.push_back(b);
  if (end - start > 6) {
    V s = b.hi - b.lo;
    int axis = s.x > s.y ? 0 : 1;
    if (s.z > s.at(axis))
      axis = 2;
    int mid = (start + end) / 2;
    nth_element(tris.begin() + start, tris.begin() + mid, tris.begin() + end,
                [axis](const Tri &a, const Tri &b) {
                  return a.mid.at(axis) < b.mid.at(axis);
                });
    tree[id].left = build(start, mid);
    tree[id].right = build(mid, end);
  }
  return id;
}
struct Ray {
  V o, d, inv;
  float t;
  Ray(V a, V b, float limit)
      : o(a), d(b), inv{1 / b.x, 1 / b.y, 1 / b.z}, t(limit) {}
  bool trace(int id, bool any) {
    const Box &b = tree[id];
    V a = b.lo - o, c = b.hi - o;
    float x = a.x * inv.x, X = c.x * inv.x, y = a.y * inv.y, Y = c.y * inv.y,
          z = a.z * inv.z, Z = c.z * inv.z;
    if (max(max(0.f, min(x, X)), max(min(y, Y), min(z, Z))) >
        min(min(t, max(x, X)), min(max(y, Y), max(z, Z))))
      return false;
    if (b.left >= 0) {
      bool l = trace(b.left, any);
      if (l && any)
        return true;
      return trace(b.right, any) || l;
    }
    bool found = false;
    for (int i = b.start; i < b.end; i++) {
      const Tri &f = tris[i];
      V e = f.b.p - f.a.p, g = f.c.p - f.a.p, h = cross(d, g);
      float det = dot(e, h);
      if (abs(det) < 1e-9f)
        continue;
      float k = 1 / det;
      V r = o - f.a.p;
      float u = dot(r, h) * k;
      if (u < 0 || u > 1)
        continue;
      V q = cross(r, e);
      float v = dot(d, q) * k;
      if (v < 0 || u + v > 1)
        continue;
      float dist = dot(g, q) * k;
      if (dist < .0001f || dist >= t)
        continue;
      found = true;
      t = dist;
      if (any)
        return true;
    }
    return found;
  }
};
