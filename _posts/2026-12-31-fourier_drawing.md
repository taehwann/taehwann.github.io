---
layout: post
title: Drawing with Discrete Fourier Transform (DFT)
date: 2026-12-31
description: Extract an image contour, derive the discrete Fourier transform, and compare reconstructions using 5 to all coefficients.
tags: graphics algorithm
categories: mathematics
giscus_comments: true
---

{::nomarkdown}
{% assign jupyter_path = "assets/jupyter/fourier_drawing.ipynb" | relative_url %}
{% capture notebook_exists %}{% file_exists assets/jupyter/fourier_drawing.ipynb %}{% endcapture %}
{% if notebook_exists == "true" %}
{% jupyter_notebook jupyter_path %}
{% else %}

<p>The Fourier drawing notebook is unavailable.</p>
{% endif %}
{:/nomarkdown}
