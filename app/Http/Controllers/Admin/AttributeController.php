<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Size;
use App\Models\Color;
use Illuminate\Http\Request;

class AttributeController extends Controller
{
    public function index()
    {
        return response()->json([
            'sizes' => Size::all(),
            'colors' => Color::all(),
        ]);
    }

    public function storeSize(Request $request)
    {
        $request->validate(['size_name' => 'required|string|unique:sizes,size_name']);
        $size = Size::create($request->only('size_name'));
        return response()->json($size);
    }

    public function destroySize(Size $size)
    {
        $size->delete();
        return response()->json(['message' => 'Size deleted']);
    }

    public function storeColor(Request $request)
    {
        $request->validate([
            'color_name' => 'required|string',
            'hex_code' => 'nullable|string'
        ]);
        $color = Color::create($request->only('color_name', 'hex_code'));
        return response()->json($color);
    }

    public function destroyColor(Color $color)
    {
        $color->delete();
        return response()->json(['message' => 'Color deleted']);
    }
}
