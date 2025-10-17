<?php
namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\User;
use Illuminate\Support\Facades\Hash;

class AdminUserSeeder extends Seeder
{
    public function run()
    {
        $email = 'admin@example.com';
        $user = User::where('email', $email)->first();
        if (!$user) {
            User::create([
                'name' => 'Administrator',
                'email' => $email,
                'password' => Hash::make('admin123'),
            ]);
        }
    }
}
