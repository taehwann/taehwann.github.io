---
layout: post
title: "Quaternion Compression for Skeletal Animation"
date: 2026-12-13
description: Compare Direct XYZW and Smallest Three, then see how adaptive bit allocation affects the motion of an animated Wyvern.
thumbnail: assets/img/posts/quaternion_quantization/thumbnail.gif
tags: graphics algorithm
categories: computer-science
giscus_comments: true
toc:
  beginning: true
---

<link rel="stylesheet" href="{{ '/assets/css/posts/quaternion_quantization.css' | relative_url }}">

<div id="quaternion_quantization-post" class="quaternion_quantization-post" markdown="1">

Can we store a 16-byte rotation in just 4 bytes without noticeably changing the animation?

{% include quaternion_quantization/intro.liquid %}

## 1. What is Quaternion Quantization?

A game character needs animations for everything from walking to casting a spell. All those clips add up in memory, on disk and in every patch that ships them.

An animation clip stores a joint’s rotation at specific times. Each stored rotation is a **key**. Here, each key is a **quaternion** with four numbers, _x, y, z, w_. At 32 bits per number, that’s 16 bytes per key.

**Quantization** saves space by rounding those numbers to values we can store in fewer bits. The trade-off is precision. A small rounding error at one joint can move the tip of a wing. You’ll compare two ways to fit a rotation into four bytes, then use the Wyvern’s animation to see where that lost precision matters.

## 2. Direct XYZW Quantization

The simplest way to fit a rotation into 32 bits is to give each of its four components 8 bits.

A rotation quaternion has length one, so **x² + y² + z² + w² = 1**. Each component must lie between −1 and 1. Direct XYZW uses that whole range for each component.

The 8 bits we assigned to each component give us 2⁸ = 256 possible bit patterns. We use 255 of them for the integers from −127 to 127, leaving −128 unused to keep the range symmetric around zero.

For example, multiply 0.37 by 127 and round to get 47. Divide by 127 on playback and you get about 0.37008.

We round each component independently, so the four decoded values may no longer have squares that add up to one. To restore unit length, we **normalize** the quaternion by dividing each component by the quaternion’s length.

## 3. Smallest Three

A rotation quaternion has length one, so we can reconstruct one component from the other three once we know its sign.

For example, if we store _x_, _y_, and _z_, we can calculate the magnitude of _w_ as √(1 − x² − y² − z²). But squaring a number loses its sign. How do we know whether _w_ was positive or negative?

Try turning the cubes below. A quaternion and its negative describe exactly the same rotation. So if the component we want to omit is negative, we can flip all four signs before storing anything. The decoder can always take the positive square root.

<figure class="demo" id="coverDemo"></figure>

### 3.1 Why drop the largest component?

Smallest Three leaves out whichever component has the largest absolute value. It stores a two-bit index to tell the decoder which of the four slots to fill. This improves precision in two ways.

**More bits per component.** After the index, we have 30 bits left. Split them three ways and each stored number gets 10 bits instead of 8.

**A narrower range.** After dropping the largest component, we can shrink the range for each remaining component from [−1, 1] to [−1/√2, 1/√2].

Let _m_ be the omitted component and _c_ any component we keep. Since we drop the largest magnitude, $$ c^2\le m^2 $$. The squares of all four components add up to 1, so

$$
2c^2\le c^2+m^2\le 1
$$

Dividing by two and taking the square root gives $$ |c|\le 1/\sqrt{2} $$.

<figure class="demo" id="gridDemo"></figure>

Drag the angle below and watch which component gets left out. The first two bits identify that component. In the diagram’s left-to-right order (low bit first), `00` means _x_, `10` means _y_, `01` means _z_, and `11` means _w_. The next three groups store the remaining components in their original order.

<figure class="demo" id="encodeDemo"></figure>

## 4. Comparing Both Methods

Now let’s compare Direct XYZW and Smallest Three using the same 32-bit budget per rotation.

For each key, we quantize the original rotation and then decode it. The **rotation error** is the smallest angular difference between the original and reconstructed orientations, measured in degrees.

For the original unit quaternion _q_ and the decoded unit quaternion $$ \hat q $$, we can write this angle in degrees as

$$
e_{\mathrm{rot}}=2\arccos\!\left(|q\cdot\hat q|\right)\times\frac{180}{\pi}
$$

The dot product measures how closely the two quaternions align. Taking its absolute value makes a quaternion and its negative count as the same rotation.

We tested our own implementations of Direct XYZW and Smallest Three on the same 191,842 rotation keys from five Wyvern clips. Each method reduced the rotation data by **75%**, from 3.07 MB (3,069,472 bytes) to 0.77 MB (767,368 bytes).

{% include quaternion_quantization/comparisonTable.liquid %}

At the same four bytes per key, Smallest Three reduced the **mean angular error by about 81%**, from 0.3923° to 0.07443°.

Why the difference? Direct XYZW uses 8 bits per component across [−1, 1]. Smallest Three uses 10 bits per stored component across the narrower range [−1/√2, 1/√2]. More bits over a smaller range mean finer steps and less rounding error.

## 5. From Rotation Error to Animation Error

The same rotation error can move the tip of a tail by very different amounts depending on which joint turns.

Hold a pencil at one end and turn your wrist slightly. The tip moves farther than the part near your fingers. Now imagine the pencil has four linked sections, like the bones in a tail.

Keep the angle fixed and move the error from joint 0 at the base to joint 3 near the tip. Watch the gap between the blue and orange tips shrink.

<figure class="demo" id="chainDemo"></figure>

A turn at the base moves all four links. A turn at joint 3 moves only the last one. Each joint turns relative to its parent. That’s its **local rotation**. When a parent turns, it carries all its children with it, even if their local rotations are perfectly preserved. The orientation you see after all those inherited turns is the joint’s **world rotation**.

The Wyvern’s tail works like this chain. At the same instant in both animations, we calculate the bone rotations and use them to position the vertices attached to those bones. The **vertex error** is the distance between a vertex’s final position in the original animation and its position in the quantized animation.

$$
e_{\mathrm{vertex}}=\sqrt{(\Delta x)^2+(\Delta y)^2+(\Delta z)^2}
$$

Each Δ is the difference between the original and reconstructed positions along one axis.

## 6. Interactive Visualization

Start with the recorded frames or select **Open GLB** to explore a model on your device. To follow along with the same animation, download the Wyvern linked in [References](#references) and open the extracted `.glb` file.

Watch the Wyvern’s tail. The heatmap colors each vertex by how far it moved from its original position. Blue means zero error. The default red threshold is 0.22 scene units. Any error at or above that threshold appears red.

Compare Direct XYZW and Smallest Three at 24 bits per rotation. Keep the frame fixed and switch to 32 bits. Which parts of the wings and tail change color? If you’re using live playback, pause first.

In live playback, lowering the threshold in _Advanced → Display options_ makes small differences easier to see. The measured errors stay exactly the same. **Keep the threshold fixed** when comparing methods or bit budgets.

{% include quaternion_quantization/lab.liquid %}

## 7. Experimental Results

### 7.1 How many bits are enough?

We tried six sizes of Smallest Three on all five Wyvern clips. We measured the angle between each original key and its decoded rotation before interpolation. The mean gives every key equal weight.

We played the original and decoded tracks side by side, keeping key times, translations, scales and skin weights unchanged. Between keys, rotations follow the shorter arc. We compared vertex positions 30 times per second, including the start and end of each clip.

The maximum is the largest vertex error we sampled. To measure error across the whole animation, we use the **root mean square (RMS)** of all vertex errors.

$$
\mathrm{RMS}=\sqrt{\frac{1}{N}\sum_{i=1}^{N} e_{\mathrm{vertex},i}^{2}}
$$

Here, $$ e\_{\mathrm{vertex},i} $$ is the position error of one vertex in one sampled frame, and $$ N $$ is the total number of those measurements. Squaring makes RMS more sensitive to large errors than a simple average. Taking the square root puts the result back in scene units, so we can compare it directly with the maximum.

{% include quaternion_quantization/budgets.liquid %}

**32 bits cut rotation storage by 75%.** Compared with 24 bits, that extra byte per key brought RMS vertex error down from 0.03331 to 0.004383. Look at the tail in the same frame before and after adding that byte.

{% include quaternion_quantization/precision.liquid %}

### 7.2 Where does the error go?

With 24-bit Smallest Three, the right hand had the largest local rotation error across all 238 sampled flight poses. The tail tip had the largest vertex error. Those peaks happened at different times.

In live playback, select _flying_, Smallest Three and 24 bits at 30 samples per second. _Worst bone in clip_ jumps to the right hand at 4.30 s (1.154°). _Worst vertex in clip_ jumps to the tail tip at 0.967 s.

{% include quaternion_quantization/peaks.liquid %}

The hand’s local angle measures one joint relative to its parent. The tail tip inherits turns all the way down the spine and tail. Several small turns can push it in the wrong direction, just as in the four-link chain. The same tail-tip vertex had the largest error in all five clips.

## 8. Adaptive Quantization

A parent joint’s rotation error carries through to its children. We’ve also seen that more bits generally give us a more accurate rotation. Put those ideas together and it makes sense to try giving a parent more bits than a child near the tip.

Imagine spending 96 bits on four joint rotations. Move eight bits from the last joint to the first and the total stays the same. Now the turn that carries the whole chain gets more precision.

{% include quaternion_quantization/allocationDemo.liquid %}

For the Wyvern, we chose one bit width for each joint’s sequence of rotation keys, called a **track**. We compared two ways to spend the same total storage budget with Smallest Three. The adaptive version pays for its metadata (one width byte per track) and any padding out of that budget.

**Uniform.** Give every key 24 bits. This is our starting point.

**Depth.** Count how many joints sit above each joint in the skeleton. Give more bits to tracks near the root and fewer to those near the tips. In flight, depths 1–5 get 32 bits, depths 6–9 get 24 bits and depths 10–14 get 16 bits.

{% include quaternion_quantization/depth.liquid %}

Does that improvement hold over a whole clip? Shorter bars mean less vertex error across all sampled frames.

{% include quaternion_quantization/rmsFigure.liquid %}

Depth reduced RMS vertex error in all five clips. In flight it fell from 0.03658 to **0.01926 scene units** at the same storage cost. In the walk, RMS fell from 0.03858 to 0.02202, but the maximum rose slightly from 0.2001 to 0.2014. A lower RMS can still leave a worse frame.

{% include quaternion_quantization/adaptive-table.liquid %}

Depth is a rough guide. Two joints at the same depth might move an entire wing or just an eyelid.

### 8.1 Quaternion Quantization in Practice

[Riot Games](https://www.riotgames.com/en/news/compressing-skeletal-animation-data) used Smallest Three in _League of Legends_. The [meshoptimizer quaternion filter](https://github.com/zeux/meshoptimizer/blob/v1.3/src/vertexfilter.cpp) uses the same idea. Both store three components and an index so the decoder can reconstruct the fourth.

## 9. Conclusion

In this article, we explored three approaches to quaternion compression: Direct XYZW quantization, Smallest Three quantization, and adaptive bit allocation.

There are many ways to represent and compress rotations. Ultimately, it comes down to how much storage we have and how efficiently we use it. Even with the same storage budget, how we represent each rotation and distribute precision across joints can make a significant difference in animation quality.

### References

- [Wyvern animated](https://sketchfab.com/3d-models/wyvern-animated-1dc70bbf15c2456a85290c8613b6c1ff) by charliecatling on Sketchfab · [Sketchfab Standard License](https://sketchfab.com/licenses)

</div>

<script defer src="{{ '/assets/js/posts/quaternion_quantization/app.min.js' | relative_url }}"></script>
<script defer src="{{ '/assets/js/posts/quaternion_quantization/lab.js' | relative_url }}"></script>
