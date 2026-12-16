package com.pixelrestaurant.ui

/** Satu baris pilihan menu */
class DialogItem(val label: String, val value: String? = null, val enabled: Boolean = true)

/**
 * Dialog/menu gaya Game Boy: kotak dengan judul, daftar pilihan (bisa
 * scroll), atau layar info. onPick dipanggil dengan index pilihan.
 */
class Dialog(
    val title: String,
    val items: List<DialogItem>,
    val infoLines: List<String>? = null,
    val onClose: (() -> Unit)? = null,
    val onPick: (Int) -> Unit = { }
)
